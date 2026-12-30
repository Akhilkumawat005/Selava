import "server-only";
import { isRazorpayConfigured } from "@/lib/env";
import { verifyPaymentHmac, verifyWebhookHmac } from "./signature";

export interface RazorpayOrderResponse {
  id: string;
  entity: "order";
  amount: number; // paise for INR, cents for USD
  currency: string;
  receipt: string;
  status: string;
}

function getRazorpayAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID!.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export interface RazorpayPaymentEntity {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
}

/**
 * Creates a server-priced Razorpay Order via Razorpay's official REST API
 * (zero extra SDK dependency, works cleanly in Vercel serverless & Edge/Node).
 */
export async function createRazorpayOrder(params: {
  amountMinor: number;
  currency: "INR" | "USD";
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  if (!isRazorpayConfigured()) {
    throw new Error("razorpay_not_configured");
  }
  if (!Number.isInteger(params.amountMinor) || params.amountMinor < 100) {
    throw new Error("invalid_order_amount");
  }

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: getRazorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountMinor,
      currency: params.currency,
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[RAZORPAY API ERROR]", res.status, text.slice(0, 200));
    throw new Error(`razorpay_upstream_${res.status}`);
  }

  return (await res.json()) as RazorpayOrderResponse;
}

/**
 * Fetches payments attached to a Razorpay Order for cron reconciliation.
 */
export async function fetchRazorpayOrderPayments(
  orderId: string
): Promise<RazorpayPaymentEntity[]> {
  if (!isRazorpayConfigured()) {
    throw new Error("razorpay_not_configured");
  }
  const res = await fetch(
    `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
    {
      method: "GET",
      headers: { Authorization: getRazorpayAuthHeader() },
      signal: AbortSignal.timeout(10_000),
    }
  );
  if (!res.ok) {
    throw new Error(`razorpay_payments_upstream_${res.status}`);
  }
  const data = (await res.json()) as { items?: RazorpayPaymentEntity[] };
  return Array.isArray(data.items) ? data.items : [];
}

/**
 * Verifies the signature returned to the browser after Razorpay Checkout completes:
 * HMAC-SHA256(`${orderId}|${paymentId}`, RAZORPAY_KEY_SECRET).
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  return verifyPaymentHmac({ ...params, secret });
}

/**
 * Verifies Razorpay's webhook HMAC signature (`x-razorpay-signature` header)
 * against the raw request body using RAZORPAY_WEBHOOK_SECRET.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";
  return verifyWebhookHmac(rawBody, signature, secret);
}
