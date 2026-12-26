import { NextRequest, NextResponse } from "next/server";
import { isRazorpayWebhookConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { fulfillCheckoutSession } from "@/lib/fulfillment";

/**
 * Razorpay Webhook endpoint (`POST /api/razorpay/webhooks`).
 * Verifies `x-razorpay-signature` with HMAC-SHA256 using RAZORPAY_WEBHOOK_SECRET
 * and idempotently fulfills `payment.captured` / `order.paid` events.
 */
export async function POST(req: NextRequest) {
  if (!isRazorpayWebhookConfigured()) {
    return NextResponse.json(
      { error: "razorpay_webhook_not_configured" },
      { status: 503 }
    );
  }

  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!signature) {
    return NextResponse.json(
      { error: "Webhook signature is required" },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature" },
      { status: 400 }
    );
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; amount?: number } };
      order?: { entity?: { id?: string; amount_paid?: number } };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = payload.event ?? "unknown";
  const rzpOrderId =
    payload.payload?.order?.entity?.id ??
    payload.payload?.payment?.entity?.order_id ??
    null;
  const paymentId = payload.payload?.payment?.entity?.id ?? null;
  const amountMinor =
    payload.payload?.order?.entity?.amount_paid ??
    payload.payload?.payment?.entity?.amount ??
    null;

  const eventId = `rzp_${eventType}_${paymentId ?? rzpOrderId ?? Date.now()}`;
  const db = getDb();

  if (db) {
    await db
      .insert(schema.stripeEventReceipts)
      .values({
        eventId,
        eventType,
        stripeSessionId: rzpOrderId,
      })
      .onConflictDoNothing({ target: schema.stripeEventReceipts.eventId });
  }

  if (
    rzpOrderId &&
    (eventType === "payment.captured" || eventType === "order.paid")
  ) {
    const outcome = await fulfillCheckoutSession({
      stripeSessionId: rzpOrderId,
      eventId,
      amountTotal: typeof amountMinor === "number" ? amountMinor : null,
      paymentMethod: "Razorpay (UPI / Card)",
    });
    if (!outcome.ok) {
      console.error("[SELAVA RAZORPAY WEBHOOK]", outcome);
    }
  }

  return NextResponse.json({ received: true, eventId });
}
