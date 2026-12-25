import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getStripe } from "@/lib/stripe";
import { fulfillCheckoutSession } from "@/lib/fulfillment";

/**
 * Vercel Cron worker (`/api/cron/fulfillment`, scheduled every 5 minutes).
 * Accepts ONLY `Authorization: Bearer <CRON_SECRET>` (never spoofable `x-vercel-cron: 1`).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "cron_not_configured" }, { status: 503 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const stripe = getStripe();
  if (!db || !stripe) {
    return NextResponse.json({ ok: true, skipped: "services_not_configured" });
  }

  const pending = await db
    .select()
    .from(schema.fulfillmentJobs)
    .where(eq(schema.fulfillmentJobs.status, "pending"))
    .limit(20);

  let completed = 0;
  for (const job of pending) {
    const session = await stripe.checkout.sessions.retrieve(job.stripeSessionId);
    if (session.payment_status === "paid") {
      const res = await fulfillCheckoutSession({
        stripeSessionId: job.stripeSessionId,
        eventId: job.eventId,
        amountTotal: session.amount_total,
      });
      if (res.ok) completed += 1;
    }
  }

  return NextResponse.json({ ok: true, checked: pending.length, completed });
}
