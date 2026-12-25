import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isAuthConfigured } from "@/lib/env";
import { requireAdminPrincipal } from "@/lib/identity/principal";

const productCreateSchema = z.object({
  id: z.string().min(1).optional(),
  slug: z.string().min(2).max(80),
  name: z.string().min(2).max(120),
  shortWord: z.string().min(2).max(20),
  category: z.enum(["poplin", "linen", "overshirts", "oxford"]),
  priceUsd: z.number().min(10).max(5000),
  priceInr: z.number().min(500).max(500000),
  tagline: z.string().min(4).max(300),
  description: z.string().min(4).max(2000),
  fabric: z.string().min(2).max(200),
  gsm: z.number().int().min(60).max(700),
  origin: z.string().min(2).max(120),
  fit: z.string().min(2).max(120),
  details: z.array(z.string()).default([]),
  care: z.array(z.string()).default([]),
  isNew: z.boolean().default(true),
  isFeaturedHero: z.boolean().default(false),
  colorways: z
    .array(
      z.object({
        name: z.string().min(1),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        sku: z.string().min(2),
        images: z.array(z.string().min(1)).min(1),
        stock: z.object({
          XS: z.number().int().min(0),
          S: z.number().int().min(0),
          M: z.number().int().min(0),
          L: z.number().int().min(0),
          XL: z.number().int().min(0),
          XXL: z.number().int().min(0),
        }),
      })
    )
    .min(1),
});

const patchSchema = z.object({
  id: z.string().min(1),
  archived: z.boolean().optional(),
  priceUsd: z.number().min(10).max(5000).optional(),
  priceInr: z.number().min(500).max(500000).optional(),
  name: z.string().min(2).max(120).optional(),
  tagline: z.string().min(4).max(300).optional(),
});

async function checkAdmin(req: NextRequest): Promise<NextResponse | null> {
  if (isAuthConfigured()) {
    const admin = await requireAdminPrincipal(req.headers);
    if (!admin) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const denied = await checkAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }

  const parsed = productCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const productId = d.id ?? `sel_${Date.now().toString(36)}`;

  await db.insert(schema.products).values({
    id: productId,
    slug: d.slug,
    name: d.name,
    shortWord: d.shortWord.toUpperCase(),
    category: d.category,
    priceUsdCents: Math.round(d.priceUsd * 100),
    priceInrPaise: Math.round(d.priceInr * 100),
    tagline: d.tagline,
    description: d.description,
    fabric: d.fabric,
    gsm: d.gsm,
    origin: d.origin,
    fit: d.fit,
    details: d.details,
    care: d.care,
    isNew: d.isNew,
    isFeaturedHero: d.isFeaturedHero,
    archived: false,
  });

  for (let i = 0; i < d.colorways.length; i++) {
    const cw = d.colorways[i];
    await db.insert(schema.productColorways).values({
      id: `${productId}_cw_${i + 1}`,
      productId,
      name: cw.name,
      hex: cw.hex,
      sku: cw.sku,
      images: cw.images,
      stock: cw.stock,
      sortOrder: i,
    });
  }

  return NextResponse.json({ ok: true, id: productId }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const denied = await checkAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { id, archived, priceUsd, priceInr, name, tagline } = parsed.data;
  await db
    .update(schema.products)
    .set({
      ...(typeof archived === "boolean" ? { archived } : {}),
      ...(typeof priceUsd === "number" ? { priceUsdCents: Math.round(priceUsd * 100) } : {}),
      ...(typeof priceInr === "number" ? { priceInrPaise: Math.round(priceInr * 100) } : {}),
      ...(name ? { name } : {}),
      ...(tagline ? { tagline } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.products.id, id));

  return NextResponse.json({ ok: true, id });
}
