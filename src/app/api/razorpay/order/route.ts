import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { isRazorpayConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";
import { createRazorpayOrder } from "@/lib/razorpay";
import {
  calculateTotals,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";
import type { OrderLineSnapshot } from "@/types/store";

const requestSchema = z.object({
  currency: z.enum(["INR", "USD"]).default("INR"),
  promoCode: z.string().trim().max(24).optional(),
  giftNote: z.string().trim().max(240).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(80),
        colorName: z.string().trim().min(1).max(80),
        size: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
        quantity: z.number().int().min(1).max(20),
        monogram: z.string().max(3).optional(),
      })
    )
    .min(1)
    .max(100),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    phone: z.string().trim().min(7).max(32),
    line1: z.string().trim().min(4).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(24),
    country: z.string().trim().min(2).max(100),
  }),
});

/**
 * Server-priced Razorpay Order endpoint (India-first: UPI, GPay, PhonePe,
 * RuPay, Cards, NetBanking). Charges INR paise strictly from Postgres catalog.
 */
export async function POST(req: NextRequest) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error: "razorpay_not_configured",
        message: "Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local or Vercel.",
      },
      { status: 503 }
    );
  }

  // Fail closed: never create a paid external order without a DB checkout_intents snapshot.
  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { error: "database_not_configured" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { items, promoCode, giftNote, shippingAddress } = parsed.data;
  const chargeCurrency = "INR" as const;
  const principal = await getRequestPrincipal(req.headers);

  const snapshots: OrderLineSnapshot[] = [];
  let subtotalUsd = 0;
  let subtotalInr = 0;

  for (const line of items) {
    let dbProd;
    let cws;
    try {
      [dbProd] = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, line.productId))
        .limit(1);
      cws = dbProd
        ? await db
            .select()
            .from(schema.productColorways)
            .where(eq(schema.productColorways.productId, dbProd.id))
        : [];
    } catch (err) {
      console.error("[SELAVA RAZORPAY DB]", err instanceof Error ? err.message : "unknown_error");
      return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
    }

    if (!dbProd || dbProd.archived) {
      return NextResponse.json(
        { error: `Product not available: ${line.productId}` },
        { status: 404 }
      );
    }

    const cw = cws.find((c) => c.name === line.colorName);
    if (!cw) {
      return NextResponse.json(
        { error: `Invalid colorway "${line.colorName}" for ${line.productId}` },
        { status: 400 }
      );
    }

    const priceUsd = Math.round(dbProd.priceUsdCents / 100);
    const priceInr = Math.round(dbProd.priceInrPaise / 100);
    const monogram = line.monogram?.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || undefined;
    const unitUsd = priceUsd + (monogram ? MONOGRAM_FEE_USD : 0);
    const unitInr = priceInr + (monogram ? MONOGRAM_FEE_INR : 0);

    snapshots.push({
      productId: line.productId,
      slug: dbProd.slug,
      name: dbProd.name,
      category: dbProd.category as OrderLineSnapshot["category"],
      colorName: cw.name,
      colorHex: cw.hex,
      size: line.size,
      quantity: line.quantity,
      monogram,
      unitPriceUsd: unitUsd,
      unitPriceInr: unitInr,
      image: cw.images[0] ?? "",
    });

    subtotalUsd += unitUsd * line.quantity;
    subtotalInr += unitInr * line.quantity;
  }

  const calc = calculateTotals(subtotalUsd, subtotalInr, promoCode);
  const subtotalPaise = Math.round(subtotalInr * 100);
  const discountPaise = Math.round(calc.discountInr * 100);
  const shippingPaise = Math.round(calc.shippingInr * 100);
  const totalPaise = Math.round(calc.totalInr * 100);

  const intentId = `ci_rzp_${crypto.randomUUID()}`;

  await db.insert(schema.checkoutIntents).values({
    id: intentId,
    principalId: principal?.id ?? null,
    status: "open",
    currency: chargeCurrency,
    promoCode: calc.promo?.code,
    subtotalCents: subtotalPaise,
    discountCents: discountPaise,
    shippingCents: shippingPaise,
    totalCents: totalPaise,
    snapshotItems: snapshots,
    shippingAddress,
    giftNote: giftNote || null,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  try {
    const rzpOrder = await createRazorpayOrder({
      amountMinor: totalPaise,
      currency: chargeCurrency,
      receipt: intentId.slice(0, 40),
      notes: {
        checkout_intent_id: intentId,
        customer_email: shippingAddress.email,
      },
    });

    await db
      .update(schema.checkoutIntents)
      .set({ stripeSessionId: rzpOrder.id })
      .where(eq(schema.checkoutIntents.id, intentId));

    return NextResponse.json({
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || process.env.RAZORPAY_KEY_ID!.trim(),
      intentId,
      prefill: {
        name: shippingAddress.fullName,
        email: shippingAddress.email,
        contact: shippingAddress.phone,
      },
    });
  } catch (err) {
    await db
      .update(schema.checkoutIntents)
      .set({ status: "expired" })
      .where(eq(schema.checkoutIntents.id, intentId))
      .catch(() => {});
    console.error("[SELAVA RAZORPAY ORDER]", err instanceof Error ? err.message : "unknown_error");
    return NextResponse.json(
      { error: "razorpay_order_failed" },
      { status: 502 }
    );
  }
}
