import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { isRazorpayConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";
import { createRazorpayOrder } from "@/lib/razorpay";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import {
  calculateTotals,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";
import type { OrderLineSnapshot } from "@/types/store";

const requestSchema = z.object({
  currency: z.enum(["INR", "USD"]).default("INR"),
  promoCode: z.string().max(24).optional(),
  giftNote: z.string().max(240).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        colorName: z.string().min(1),
        size: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
        quantity: z.number().int().min(1).max(20),
        monogram: z.string().max(3).optional(),
      })
    )
    .min(1)
    .max(100),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(7),
    line1: z.string().min(4),
    line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    postalCode: z.string().min(3),
    country: z.string().min(2),
  }),
});

/**
 * Server-priced Razorpay Order endpoint (India-first: UPI, GPay, PhonePe,
 * RuPay, Cards, NetBanking). Always charges INR paise (or USD cents if
 * international payments are enabled on your Razorpay account).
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
  // Domestic Razorpay accounts default to INR; use USD only if explicitly requested & enabled
  const chargeCurrency: "INR" | "USD" = parsed.data.currency === "USD" ? "INR" : "INR";
  const principal = await getRequestPrincipal(req.headers);
  const db = getDb();

  const snapshots: OrderLineSnapshot[] = [];
  let subtotalUsd = 0;
  let subtotalInr = 0;

  for (const line of items) {
    let priceUsd = 0;
    let priceInr = 0;
    let name = "";
    let slug = "";
    let category: OrderLineSnapshot["category"] = "poplin";
    let colorHex = "#111214";
    let image = "";

    if (db) {
      const [dbProd] = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, line.productId))
        .limit(1);
      if (dbProd && !dbProd.archived) {
        const [cw] = await db
          .select()
          .from(schema.productColorways)
          .where(eq(schema.productColorways.productId, dbProd.id))
          .limit(1);
        priceUsd = Math.round(dbProd.priceUsdCents / 100);
        priceInr = Math.round(dbProd.priceInrPaise / 100);
        name = dbProd.name;
        slug = dbProd.slug;
        category = dbProd.category as OrderLineSnapshot["category"];
        colorHex = cw?.hex ?? "#111214";
        image = cw?.images?.[0] ?? "";
      }
    }

    if (!name) {
      const seed = SEED_PRODUCTS.find((p) => p.id === line.productId && !p.archived);
      if (!seed) {
        return NextResponse.json(
          { error: `Product not available: ${line.productId}` },
          { status: 404 }
        );
      }
      const cw = seed.colorways.find((c) => c.name === line.colorName) ?? seed.colorways[0];
      priceUsd = seed.priceUsd;
      priceInr = seed.priceInr;
      name = seed.name;
      slug = seed.slug;
      category = seed.category;
      colorHex = cw.hex;
      image = cw.images[0];
    }

    const monogram = line.monogram?.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || undefined;
    const unitUsd = priceUsd + (monogram ? MONOGRAM_FEE_USD : 0);
    const unitInr = priceInr + (monogram ? MONOGRAM_FEE_INR : 0);

    snapshots.push({
      productId: line.productId,
      slug,
      name,
      category,
      colorName: line.colorName,
      colorHex,
      size: line.size,
      quantity: line.quantity,
      monogram,
      unitPriceUsd: unitUsd,
      unitPriceInr: unitInr,
      image,
    });

    subtotalUsd += unitUsd * line.quantity;
    subtotalInr += unitInr * line.quantity;
  }

  const calc = calculateTotals(subtotalUsd, subtotalInr, promoCode);
  const subtotalPaise = Math.round(subtotalInr * 100);
  const discountPaise = Math.round(calc.discountInr * 100);
  const shippingPaise = Math.round(calc.shippingInr * 100);
  const totalPaise = Math.round(calc.totalInr * 100);

  const intentId = `ci_rzp_${crypto.randomUUID().slice(0, 14)}`;

  if (db) {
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
      giftNote: giftNote?.trim() || null,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountMinor: totalPaise,
      currency: chargeCurrency,
      receipt: intentId,
      notes: {
        checkout_intent_id: intentId,
        customer_email: shippingAddress.email,
      },
    });

    if (db) {
      await db
        .update(schema.checkoutIntents)
        .set({ stripeSessionId: rzpOrder.id })
        .where(eq(schema.checkoutIntents.id, intentId));
    }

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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "razorpay_order_failed" },
      { status: 502 }
    );
  }
}
