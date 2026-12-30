import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isAuthConfigured } from "@/lib/env";
import { requireAdminPrincipal } from "@/lib/identity/principal";

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith("/images/")) {
    let decoded = url;
    try {
      decoded = decodeURIComponent(url);
    } catch {
      return false;
    }
    return !decoded.includes("..") && !decoded.includes("\\");
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const productCreateSchema = z.object({
  id: z.string().trim().regex(/^[a-zA-Z0-9_-]{2,80}$/).optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80),
  name: z.string().trim().min(2).max(120),
  shortWord: z.string().trim().min(2).max(20),
  category: z.enum(["poplin", "linen", "overshirts", "oxford"]),
  priceUsd: z.number().min(10).max(5000),
  priceInr: z.number().min(500).max(500000),
  tagline: z.string().trim().min(4).max(300),
  description: z.string().trim().min(4).max(2000),
  fabric: z.string().trim().min(2).max(200),
  gsm: z.number().int().min(60).max(700),
  origin: z.string().trim().min(2).max(120),
  fit: z.string().trim().min(2).max(120),
  details: z.array(z.string().trim().max(240)).max(20).default([]),
  care: z.array(z.string().trim().max(240)).max(20).default([]),
  isNew: z.boolean().default(true),
  isFeaturedHero: z.boolean().default(false),
  colorways: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        sku: z.string().trim().min(2).max(60),
        images: z
          .array(z.string().trim().min(1).max(500).refine(isSafeImageUrl, "Image must be /images/... or https:// URL"))
          .min(1)
          .max(12),
        stock: z.object({
          XS: z.number().int().min(0).max(10000),
          S: z.number().int().min(0).max(10000),
          M: z.number().int().min(0).max(10000),
          L: z.number().int().min(0).max(10000),
          XL: z.number().int().min(0).max(10000),
          XXL: z.number().int().min(0).max(10000),
        }),
      })
    )
    .min(1)
    .max(20)
    .superRefine((cws, ctx) => {
      const names = new Set<string>();
      const skus = new Set<string>();
      for (const cw of cws) {
        if (names.has(cw.name)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Duplicate colorway name: ${cw.name}` });
        }
        if (skus.has(cw.sku)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Duplicate SKU: ${cw.sku}` });
        }
        names.add(cw.name);
        skus.add(cw.sku);
      }
    }),
});

const patchSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    archived: z.boolean().optional(),
    priceUsd: z.number().min(10).max(5000).optional(),
    priceInr: z.number().min(500).max(500000).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    tagline: z.string().trim().min(4).max(300).optional(),
  })
  .refine(
    (d) =>
      typeof d.archived === "boolean" ||
      typeof d.priceUsd === "number" ||
      typeof d.priceInr === "number" ||
      Boolean(d.name) ||
      Boolean(d.tagline),
    { message: "Provide at least one field to update" }
  );

async function checkAdmin(req: NextRequest): Promise<NextResponse | null> {
  // Fail closed: never allow unauthenticated admin mutations if auth secrets are absent.
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: "auth_not_configured" }, { status: 503 });
  }
  const admin = await requireAdminPrincipal(req.headers);
  if (!admin) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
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
  const productId = d.id ?? `sel_${crypto.randomUUID()}`;

  try {
    // Atomic insert: never leave orphan products or partial colorways on error.
    await db.transaction(async (tx) => {
      await tx.insert(schema.products).values({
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
        await tx.insert(schema.productColorways).values({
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
    });
  } catch (err) {
    const code =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      return NextResponse.json(
        { error: "Product ID, slug, or SKU already exists" },
        { status: 409 }
      );
    }
    console.error("[SELAVA ADMIN PRODUCT POST]", err instanceof Error ? err.message : "unknown_error");
    return NextResponse.json({ error: "product_create_failed" }, { status: 500 });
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
  try {
    const updated = await db
      .update(schema.products)
      .set({
        ...(typeof archived === "boolean" ? { archived } : {}),
        ...(typeof priceUsd === "number" ? { priceUsdCents: Math.round(priceUsd * 100) } : {}),
        ...(typeof priceInr === "number" ? { priceInrPaise: Math.round(priceInr * 100) } : {}),
        ...(name ? { name } : {}),
        ...(tagline ? { tagline } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.products.id, id))
      .returning({ id: schema.products.id });

    if (updated.length === 0) {
      return NextResponse.json({ error: "product_not_found" }, { status: 404 });
    }
  } catch (err) {
    console.error("[SELAVA ADMIN PRODUCT PATCH]", err instanceof Error ? err.message : "unknown_error");
    return NextResponse.json({ error: "product_update_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
