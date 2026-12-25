import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getStripe } from "@/lib/stripe";
import { fulfillCheckoutSession } from "@/lib/fulfillment";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "stripe_webhook_not_configured" },
      { status: 503 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Webhook signature is required" },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    return NextResponse.json(
      { error: `Invalid webhook signature: ${err instanceof Error ? err.message : "unknown"}` },
      { status: 400 }
    );
  }

  const db = getDb();
  const sessionObj =
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
      ? (event.data.object as Stripe.Checkout.Session)
      : null;

  // Record immutable event receipt for strict idempotency
  if (db) {
    await db
      .insert(schema.stripeEventReceipts)
      .values({
        eventId: event.id,
        eventType: event.type,
        stripeSessionId: sessionObj?.id ?? null,
      })
      .onConflictDoNothing({ target: schema.stripeEventReceipts.eventId });
  }

  if (sessionObj && sessionObj.payment_status === "paid") {
    const outcome = await fulfillCheckoutSession({
      stripeSessionId: sessionObj.id,
      eventId: event.id,
      amountTotal: sessionObj.amount_total,
    });
    if (!outcome.ok) {
      console.error("[SELAVA WEBHOOK FULFILLMENT]", outcome);
    }
  }

  return NextResponse.json({ received: true, eventId: event.id });
}
