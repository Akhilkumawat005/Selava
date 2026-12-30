import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isRazorpayConfigured, isStripeCheckoutConfigured } from "@/lib/env";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import {
  calculateTotals,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";

const checkoutSchema = z.object({
  currency: z.enum(["USD", "INR"]),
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
        // Accepted strictly in credential-free local demo mode only (ignored when DB or live payments exist).
        clientFallback: z
          .object({
            name: z.string().trim().min(1).max(120),
            priceUsd: z.number().min(10).max(5000),
            priceInr: z.number().min(500).max(500000),
          })
          .optional(),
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
 * Server-priced checkout preview/demo calculation endpoint.
 * When Postgres is configured, prices are read strictly from `app_private.products`
 * (never trusting clientFallback or falling back to archived seed records).
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed JSON body" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { items, promoCode } = parsed.data;
  const db = getDb();
  const allowLocalFallback =
    !db && !isRazorpayConfigured() && !isStripeCheckoutConfigured();

  let subtotalUsd = 0;
  let subtotalInr = 0;
  let seedVerified = true;

  for (const item of items) {
    const cleanMonogram = item.monogram?.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || "";
    const monoFeeUsd = cleanMonogram ? MONOGRAM_FEE_USD : 0;
    const monoFeeInr = cleanMonogram ? MONOGRAM_FEE_INR : 0;

    if (db) {
      let dbProd;
      let cws;
      try {
        [dbProd] = await db
          .select()
          .from(schema.products)
          .where(eq(schema.products.id, item.productId))
          .limit(1);
        cws = dbProd
          ? await db
              .select()
              .from(schema.productColorways)
              .where(eq(schema.productColorways.productId, dbProd.id))
          : [];
      } catch (err) {
        console.error("[SELAVA CHECKOUT DB]", err instanceof Error ? err.message : "unknown_error");
        return NextResponse.json(
          { error: "database_unavailable" },
          { status: 503 }
        );
      }
      if (!dbProd || dbProd.archived) {
        return NextResponse.json(
          { error: `Product not available: ${item.productId}` },
          { status: 404 }
        );
      }
      if (!cws.some((c) => c.name === item.colorName)) {
        return NextResponse.json(
          { error: `Invalid colorway "${item.colorName}" for ${item.productId}` },
          { status: 400 }
        );
      }
      subtotalUsd += (Math.round(dbProd.priceUsdCents / 100) + monoFeeUsd) * item.quantity;
      subtotalInr += (Math.round(dbProd.priceInrPaise / 100) + monoFeeInr) * item.quantity;
    } else {
      const seedProd = SEED_PRODUCTS.find((p) => p.id === item.productId && !p.archived);
      if (seedProd) {
        if (!seedProd.colorways.some((c) => c.name === item.colorName)) {
          return NextResponse.json(
            { error: `Invalid colorway "${item.colorName}" for ${item.productId}` },
            { status: 400 }
          );
        }
        subtotalUsd += (seedProd.priceUsd + monoFeeUsd) * item.quantity;
        subtotalInr += (seedProd.priceInr + monoFeeInr) * item.quantity;
      } else if (allowLocalFallback && item.clientFallback) {
        seedVerified = false;
        subtotalUsd += (item.clientFallback.priceUsd + monoFeeUsd) * item.quantity;
        subtotalInr += (item.clientFallback.priceInr + monoFeeInr) * item.quantity;
      } else {
        return NextResponse.json(
          { error: `Unknown product ${item.productId}` },
          { status: 404 }
        );
      }
    }
  }

  const totals = calculateTotals(subtotalUsd, subtotalInr, promoCode);
  const rand = crypto.randomInt(100000, 999999);
  const sessionId = `cs_srv_${Date.now().toString(36)}_${rand}`;
  const orderNumber = `SLV-${new Date().getFullYear()}-${rand}`;

  return NextResponse.json({
    sessionId,
    orderNumber,
    serverVerified: seedVerified,
    subtotalUsd,
    subtotalInr,
    promoCode: totals.promo?.code,
    discountUsd: totals.discountUsd,
    discountInr: totals.discountInr,
    shippingUsd: totals.shippingUsd,
    shippingInr: totals.shippingInr,
    totalUsd: totals.totalUsd,
    totalInr: totals.totalInr,
    createdAt: new Date().toISOString(),
  });
}
