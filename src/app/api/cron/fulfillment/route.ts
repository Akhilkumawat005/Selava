import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isRazorpayConfigured } from "@/lib/env";
import { fetchRazorpayOrderPayments } from "@/lib/razorpay";
import { getStripe } from "@/lib/stripe";
import { fulfillCheckoutSession } from "@/lib/fulfillment";

const MAX_ATTEMPTS = 5;

function timingSafeBearerEquals(header: string, secret: string): boolean {
  const actualHash = crypto.createHash("sha256").update(header).digest();
  const expectedHash = crypto.createHash("sha256").update(`Bearer ${secret}`).digest();
  return crypto.timingSafeEqual(actualHash, expectedHash);
}

/**
 * Vercel Cron worker (`/api/cron/fulfillment`, scheduled daily at 00:00 UTC for Hobby plan).
 * Accepts ONLY `Authorization: Bearer <CRON_SECRET>` (never spoofable `x-vercel-cron: 1`).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "cron_not_configured" }, { status: 503 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!timingSafeBearerEquals(authHeader, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: true, skipped: "database_not_configured" });
  }

  const stripe = getStripe();
  const rzpReady = isRazorpayConfigured();
  if (!stripe && !rzpReady) {
    return NextResponse.json({ ok: true, skipped: "payment_gateways_not_configured" });
  }

  const pending = await db
    .select()
    .from(schema.fulfillmentJobs)
    .where(eq(schema.fulfillmentJobs.status, "pending"))
    .orderBy(asc(schema.fulfillmentJobs.updatedAt))
    .limit(20);

  let completed = 0;
  let failed = 0;
  let skipped = 0;

  for (const job of pending) {
    const isRazorpay = job.stripeSessionId.startsWith("order_");
    try {
      if (isRazorpay) {
        if (!rzpReady) {
          skipped += 1;
          continue;
        }
        const payments = await fetchRazorpayOrderPayments(job.stripeSessionId);
        const captured = payments.find((p) => p.status === "captured");
        if (captured) {
          const res = await fulfillCheckoutSession({
            stripeSessionId: job.stripeSessionId,
            eventId: job.eventId,
            amountTotal: captured.amount,
            paymentMethod: "Razorpay (UPI / Card)",
          });
          if (res.ok) {
            completed += 1;
          } else {
            failed += 1;
            await db
              .update(schema.fulfillmentJobs)
              .set({
                attempts: job.attempts + 1,
                lastError: (res.error ?? "fulfillment_failed").slice(0, 300),
                updatedAt: new Date(),
              })
              .where(eq(schema.fulfillmentJobs.id, job.id))
              .catch(() => {});
          }
        } else {
          skipped += 1;
          await db
            .update(schema.fulfillmentJobs)
            .set({ updatedAt: new Date() })
            .where(eq(schema.fulfillmentJobs.id, job.id))
            .catch(() => {});
        }
      } else {
        if (!stripe) {
          skipped += 1;
          continue;
        }
        const session = await stripe.checkout.sessions.retrieve(job.stripeSessionId);
        if (session.payment_status === "paid") {
          const res = await fulfillCheckoutSession({
            stripeSessionId: job.stripeSessionId,
            eventId: job.eventId,
            amountTotal: session.amount_total,
          });
          if (res.ok) {
            completed += 1;
          } else {
            failed += 1;
            await db
              .update(schema.fulfillmentJobs)
              .set({
                attempts: job.attempts + 1,
                lastError: (res.error ?? "fulfillment_failed").slice(0, 300),
                updatedAt: new Date(),
              })
              .where(eq(schema.fulfillmentJobs.id, job.id))
              .catch(() => {});
          }
        } else if (session.status === "expired") {
          await db
            .update(schema.fulfillmentJobs)
            .set({ status: "needs_attention", lastError: "stripe_session_expired", updatedAt: new Date() })
            .where(eq(schema.fulfillmentJobs.id, job.id));
          failed += 1;
        } else {
          skipped += 1;
          await db
            .update(schema.fulfillmentJobs)
            .set({ updatedAt: new Date() })
            .where(eq(schema.fulfillmentJobs.id, job.id))
            .catch(() => {});
        }
      }
    } catch (err) {
      failed += 1;
      const nextAttempts = job.attempts + 1;
      const message = (err instanceof Error ? err.message : "unknown_error").slice(0, 300);
      await db
        .update(schema.fulfillmentJobs)
        .set({
          attempts: nextAttempts,
          status: nextAttempts >= MAX_ATTEMPTS ? "needs_attention" : "pending",
          lastError: message,
          updatedAt: new Date(),
        })
        .where(eq(schema.fulfillmentJobs.id, job.id))
        .catch(() => {});
    }
  }

  return NextResponse.json({ ok: true, checked: pending.length, completed, failed, skipped });
}
