import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getAppOrigin, isStripeCheckoutConfigured } from "@/lib/env";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";
import { getStripe } from "@/lib/stripe";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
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
  const db = getDb();

  // Resolve canonical server prices (Postgres first, seed catalog fallback)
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
  const isInr = currency === "INR";
  const subtotalCents = Math.round((isInr ? subtotalInr : subtotalUsd) * 100);
  const discountCents = Math.round((isInr ? calc.discountInr : calc.discountUsd) * 100);
  const shippingCents = Math.round((isInr ? calc.shippingInr : calc.shippingUsd) * 100);
  const totalCents = Math.round((isInr ? calc.totalInr : calc.totalUsd) * 100);

  const intentId = `ci_${crypto.randomUUID().slice(0, 16)}`;
  const origin = getAppOrigin();

  // Persist immutable snapshot before redirecting to Stripe
  if (db) {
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
  }

  // Optional one-time Stripe coupon for promo percentage discounts
  let discounts: { coupon: string }[] | undefined;
  if (calc.promo?.discountPercent) {
    const coupon = await stripe.coupons.create({
      percent_off: calc.promo.discountPercent,
      duration: "once",
      name: `${calc.promo.code} — ${calc.promo.label}`,
    });
    discounts = [{ coupon: coupon.id }];
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: shippingAddress.email,
      currency: isInr ? "inr" : "usd",
      line_items: [
        ...snapshots.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: isInr ? "inr" : "usd",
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
                    currency: isInr ? "inr" : "usd",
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

  if (db) {
    await db
      .update(schema.checkoutIntents)
      .set({ stripeSessionId: session.id })
      .where(eq(schema.checkoutIntents.id, intentId));
  }

  return NextResponse.json({
    sessionId: session.id,
    url: session.url,
    intentId,
  });
}
