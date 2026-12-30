import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getAppOrigin, isStripeCheckoutConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";
import { getStripe } from "@/lib/stripe";
import {
  calculateTotals,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";
import type { OrderLineSnapshot } from "@/types/store";

const requestSchema = z.object({
  currency: z.enum(["USD", "INR"]),
  promoCode: z.string().max(24).optional(),
  giftNote: z.string().max(240).optional(),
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

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe || !isStripeCheckoutConfigured()) {
    return NextResponse.json(
      {
        error: "stripe_not_configured",
        message: "Add STRIPE_SECRET_KEY in .env.local or Vercel to accept live Stripe payments.",
      },
      { status: 503 }
    );
  }

  // Fail closed: never create a paid external session without a DB checkout_intents snapshot.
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

  const { currency, items, promoCode, giftNote, shippingAddress } = parsed.data;
  const principal = await getRequestPrincipal(req.headers);

  // Resolve canonical server prices strictly from Postgres (never fall back to stale seed).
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
      console.error("[SELAVA STRIPE DB]", err instanceof Error ? err.message : "unknown_error");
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
  const isInr = currency === "INR";
  const stripeCurrency = isInr ? "inr" : "usd";
  const subtotalCents = Math.round((isInr ? subtotalInr : subtotalUsd) * 100);
  const discountCents = Math.round((isInr ? calc.discountInr : calc.discountUsd) * 100);
  const shippingCents = Math.round((isInr ? calc.shippingInr : calc.shippingUsd) * 100);
  const totalCents = Math.round((isInr ? calc.totalInr : calc.totalUsd) * 100);

  const intentId = `ci_${crypto.randomUUID()}`;
  const origin = getAppOrigin();

  // Persist immutable snapshot before redirecting to Stripe
  await db.insert(schema.checkoutIntents).values({
    id: intentId,
    principalId: principal?.id ?? null,
    status: "open",
    currency,
    promoCode: calc.promo?.code,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    snapshotItems: snapshots,
    shippingAddress,
    giftNote: giftNote?.trim() || null,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  // Use fixed amount_off matching discountCents so Stripe's amount_total reconciles exactly.
  let discounts: { coupon: string }[] | undefined;
  if (calc.promo && discountCents > 0) {
    const coupon = await stripe.coupons.create(
      {
        amount_off: discountCents,
        currency: stripeCurrency,
        duration: "once",
        name: `${calc.promo.code} — ${calc.promo.label}`,
      },
      { idempotencyKey: `selava-coupon-${intentId}` }
    );
    discounts = [{ coupon: coupon.id }];
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: shippingAddress.email,
      currency: stripeCurrency,
      line_items: [
        ...snapshots.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: stripeCurrency,
            unit_amount: Math.round((isInr ? item.unitPriceInr : item.unitPriceUsd) * 100),
            product_data: {
              name: `${item.name} — ${item.colorName} (${item.size})`,
              description: item.monogram ? `Cuff monogram: ${item.monogram}` : undefined,
            },
          },
        })),
      ],
      ...(discounts ? { discounts } : {}),
      ...(shippingCents > 0
        ? {
            shipping_options: [
              {
                shipping_rate_data: {
                  type: "fixed_amount",
                  fixed_amount: {
                    amount: shippingCents,
                    currency: stripeCurrency,
                  },
                  display_name: "Express Studio Shipping",
                },
              },
            ],
          }
        : {}),
      metadata: {
        checkout_intent_id: intentId,
        principal_id: principal?.id ?? "",
      },
      success_url: `${origin}/result?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart?canceled=1`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    },
    { idempotencyKey: `selava-checkout-${intentId}` }
  );

  await db
    .update(schema.checkoutIntents)
    .set({ stripeSessionId: session.id })
    .where(eq(schema.checkoutIntents.id, intentId));

  return NextResponse.json({
    sessionId: session.id,
    url: session.url,
    intentId,
  });
}
