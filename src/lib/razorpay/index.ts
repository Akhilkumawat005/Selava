import "server-only";
import crypto from "node:crypto";
import { isRazorpayConfigured } from "@/lib/env";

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
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Razorpay order creation failed (${res.status}): ${text.slice(0, 200)}`);
  }

  return (await res.json()) as RazorpayOrderResponse;
}

function safeHexEqual(aHex: string, bHex: string): boolean {
  if (!aHex || !bHex || aHex.length !== bHex.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(aHex, "hex"), Buffer.from(bHex, "hex"));
  } catch {
    return false;
  }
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
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  return safeHexEqual(expected, params.signature.trim());
}

/**
 * Verifies Razorpay's webhook HMAC signature (`x-razorpay-signature` header)
 * against the raw request body using RAZORPAY_WEBHOOK_SECRET.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return safeHexEqual(expected, signature.trim());
}
