import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import {
  calculateTotals,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";

const checkoutSchema = z.object({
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
        // For user-created Admin Studio products stored locally in demo mode,
        // fallback metadata is accepted strictly with sane bounds.
        clientFallback: z
          .object({
            name: z.string(),
            priceUsd: z.number().min(10).max(5000),
            priceInr: z.number().min(500).max(500000),
          })
          .optional(),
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
 * Server-priced checkout intent endpoint matching the MarcosCamara01 reference
 * contract: prices and promo discounts are recomputed strictly on the server
 * from the canonical catalog instead of trusting client totals.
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

  let subtotalUsd = 0;
  let subtotalInr = 0;
  let seedVerified = true;

  for (const item of items) {
    const seedProd = SEED_PRODUCTS.find((p) => p.id === item.productId);
    const monoFeeUsd = item.monogram?.trim() ? MONOGRAM_FEE_USD : 0;
    const monoFeeInr = item.monogram?.trim() ? MONOGRAM_FEE_INR : 0;

    if (seedProd) {
      subtotalUsd += (seedProd.priceUsd + monoFeeUsd) * item.quantity;
      subtotalInr += (seedProd.priceInr + monoFeeInr) * item.quantity;
    } else if (item.clientFallback) {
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

  const totals = calculateTotals(subtotalUsd, subtotalInr, promoCode);
  const rand = Math.floor(1000 + Math.random() * 9000);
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
