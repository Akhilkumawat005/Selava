import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";

const MAX_CART_LINES = 50;

const addSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  colorName: z.string().trim().min(1).max(80),
  size: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
  quantity: z.number().int().min(1).max(20).default(1),
  monogram: z.string().max(3).optional(),
});

const patchSchema = z.object({
  id: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(0).max(20),
});

export async function GET(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  const principal = await getRequestPrincipal(req.headers);
  if (!principal) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const items = await db
    .select()
    .from(schema.cartItems)
    .where(eq(schema.cartItems.principalId, principal.id));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  const principal = await getRequestPrincipal(req.headers);
  if (!principal) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const [prod] = await db
    .select({ id: schema.products.id, archived: schema.products.archived })
    .from(schema.products)
    .where(eq(schema.products.id, parsed.data.productId))
    .limit(1);
  if (!prod || prod.archived) {
    return NextResponse.json({ error: "product_not_found" }, { status: 404 });
  }

  const cws = await db
    .select({ name: schema.productColorways.name })
    .from(schema.productColorways)
    .where(eq(schema.productColorways.productId, prod.id));
  if (!cws.some((c) => c.name === parsed.data.colorName)) {
    return NextResponse.json({ error: "invalid_colorway" }, { status: 400 });
  }

  const existing = await db
    .select({ id: schema.cartItems.id })
    .from(schema.cartItems)
    .where(eq(schema.cartItems.principalId, principal.id));
  if (existing.length >= MAX_CART_LINES) {
    return NextResponse.json({ error: "cart_limit_reached" }, { status: 409 });
  }

  const monogram =
    parsed.data.monogram?.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || null;
  const lineId = `line_${crypto.randomUUID()}`;

  try {
    const [inserted] = await db
      .insert(schema.cartItems)
      .values({
        id: lineId,
        principalId: principal.id,
        productId: parsed.data.productId,
        colorName: parsed.data.colorName,
        size: parsed.data.size,
        quantity: parsed.data.quantity,
        monogram,
      })
      .returning();

    return NextResponse.json({ item: inserted }, { status: 201 });
  } catch (err) {
    const code =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23503") {
      return NextResponse.json({ error: "product_not_found" }, { status: 404 });
    }
    console.error("[SELAVA CART POST]", err instanceof Error ? err.message : "unknown_error");
    return NextResponse.json({ error: "cart_add_failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  const principal = await getRequestPrincipal(req.headers);
  if (!principal) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  if (parsed.data.quantity === 0) {
    const deleted = await db
      .delete(schema.cartItems)
      .where(
        and(eq(schema.cartItems.id, parsed.data.id), eq(schema.cartItems.principalId, principal.id))
      )
      .returning({ id: schema.cartItems.id });
    if (deleted.length === 0) {
      return NextResponse.json({ error: "cart_item_not_found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  }

  const [updated] = await db
    .update(schema.cartItems)
    .set({ quantity: parsed.data.quantity, updatedAt: new Date() })
    .where(
      and(eq(schema.cartItems.id, parsed.data.id), eq(schema.cartItems.principalId, principal.id))
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "cart_item_not_found" }, { status: 404 });
  }

  return NextResponse.json({ item: updated });
}
