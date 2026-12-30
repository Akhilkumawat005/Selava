import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isRazorpayConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { fulfillCheckoutSession } from "@/lib/fulfillment";

const verifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(80),
  razorpay_payment_id: z.string().trim().min(1).max(80),
  razorpay_signature: z.string().trim().min(1).max(160),
});

/**
 * Verifies the cryptographic HMAC-SHA256 payment signature returned by the
 * Razorpay Checkout modal, logs an idempotent receipt, and fulfills the order.
 */
export async function POST(req: NextRequest) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "razorpay_not_configured" },
      { status: 503 }
    );
  }

  const parsed = verifySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Missing Razorpay payment fields" }, { status: 400 });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  const valid = verifyRazorpayPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
  }

  const db = getDb();
  const eventId = `rzp_verify_${razorpay_payment_id}`;

  if (db) {
    await db
      .insert(schema.stripeEventReceipts)
      .values({
        eventId,
        eventType: "razorpay.payment.verified",
        stripeSessionId: razorpay_order_id,
      })
      .onConflictDoNothing({ target: schema.stripeEventReceipts.eventId });

    const outcome = await fulfillCheckoutSession({
      stripeSessionId: razorpay_order_id,
      eventId,
      paymentMethod: "Razorpay (UPI / Card)",
    });

    if (!outcome.ok) {
      return NextResponse.json(
        { error: outcome.error ?? "fulfillment_failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      verified: true,
      sessionId: razorpay_order_id,
      orderId: outcome.orderId,
    });
  }

  return NextResponse.json({
    verified: true,
    sessionId: razorpay_order_id,
    paymentId: razorpay_payment_id,
  });
}
