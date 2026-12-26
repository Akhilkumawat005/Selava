import "server-only";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { sendOrderConfirmationEmail } from "@/lib/email/resend";

function formatMinorUnits(cents: number, currency: string): string {
  const code = currency.toUpperCase();
  return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency: code,
    maximumFractionDigits: code === "INR" ? 0 : 2,
  }).format(cents / 100);
}

/**
 * Idempotent fulfillment engine: converts a paid Stripe Checkout Session into
 * exactly one durable `orders` row from the server-created `checkout_intents`
 * snapshot, clears the buyer's cart, and sends an idempotent Resend confirmation.
 */
export async function fulfillCheckoutSession(params: {
  stripeSessionId: string;
  eventId: string;
  amountTotal?: number | null;
  paymentMethod?: string;
}): Promise<{ ok: boolean; orderId?: string; skipped?: boolean; error?: string }> {
  const db = getDb();
  if (!db) return { ok: false, error: "database_not_configured" };

  // 1. Check if already fulfilled (strict idempotency)
  const [existingOrder] = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(eq(schema.orders.stripeSessionId, params.stripeSessionId))
    .limit(1);

  if (existingOrder) {
    return { ok: true, orderId: existingOrder.id, skipped: true };
  }

  // 2. Ensure durable fulfillment job exists
  const jobId = `job_${crypto.randomUUID().slice(0, 12)}`;
  await db
    .insert(schema.fulfillmentJobs)
    .values({
      id: jobId,
      stripeSessionId: params.stripeSessionId,
      eventId: params.eventId,
      status: "pending",
      attempts: 1,
    })
    .onConflictDoNothing({ target: schema.fulfillmentJobs.stripeSessionId });

  // 3. Load immutable checkout intent snapshot (never reads live cart!)
  const [intent] = await db
    .select()
    .from(schema.checkoutIntents)
    .where(eq(schema.checkoutIntents.stripeSessionId, params.stripeSessionId))
    .limit(1);

  if (!intent) {
    await db
      .update(schema.fulfillmentJobs)
      .set({
        status: "needs_attention",
        lastError: "missing_checkout_intent_snapshot",
        updatedAt: new Date(),
      })
      .where(eq(schema.fulfillmentJobs.stripeSessionId, params.stripeSessionId));
    return { ok: false, error: "missing_checkout_intent_snapshot" };
  }

  // 4. Reconcile paid amount against snapshot
  if (
    typeof params.amountTotal === "number" &&
    params.amountTotal !== intent.totalCents
  ) {
    await db
      .update(schema.fulfillmentJobs)
      .set({
        status: "needs_attention",
        lastError: `amount_mismatch: expected ${intent.totalCents}, got ${params.amountTotal}`,
        updatedAt: new Date(),
      })
      .where(eq(schema.fulfillmentJobs.stripeSessionId, params.stripeSessionId));
    return { ok: false, error: "amount_mismatch" };
  }

  // 5. Persist order atomically + mark intent paid + clear buyer cart
  const orderId = `ord_${crypto.randomUUID().slice(0, 12)}`;
  const orderNumber = `SLV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  await db
    .insert(schema.orders)
    .values({
      id: orderId,
      orderNumber,
      principalId: intent.principalId,
      checkoutIntentId: intent.id,
      stripeSessionId: params.stripeSessionId,
      status: "confirmed",
      currency: intent.currency,
      promoCode: intent.promoCode,
      subtotalCents: intent.subtotalCents,
      discountCents: intent.discountCents,
      shippingCents: intent.shippingCents,
      totalCents: intent.totalCents,
      items: intent.snapshotItems,
      shippingAddress: intent.shippingAddress,
      giftNote: intent.giftNote,
      paymentMethod: params.paymentMethod ?? "Stripe Checkout",
    })
    .onConflictDoNothing({ target: schema.orders.stripeSessionId });

  await db
    .update(schema.checkoutIntents)
    .set({ status: "paid" })
    .where(eq(schema.checkoutIntents.id, intent.id));

  if (intent.principalId) {
    await db
      .delete(schema.cartItems)
      .where(eq(schema.cartItems.principalId, intent.principalId));
  }

  // 6. Send idempotent Resend confirmation email
  const mailResult = await sendOrderConfirmationEmail({
    to: intent.shippingAddress.email,
    orderNumber,
    currency: intent.currency,
    totalFormatted: formatMinorUnits(intent.totalCents, intent.currency),
    items: intent.snapshotItems,
    giftNote: intent.giftNote ?? undefined,
  });

  if (mailResult.sent) {
    await db
      .update(schema.orders)
      .set({ confirmationEmailSentAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.orders.id, orderId));
  }

  // 7. Mark fulfillment job complete
  await db
    .update(schema.fulfillmentJobs)
    .set({
      status: "completed",
      completedAt: new Date(),
      lastError: mailResult.sent ? null : mailResult.error ?? null,
      updatedAt: new Date(),
    })
    .where(eq(schema.fulfillmentJobs.stripeSessionId, params.stripeSessionId));

  return { ok: true, orderId };
}
