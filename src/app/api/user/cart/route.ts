import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";

const addSchema = z.object({
  productId: z.string().min(1).max(80),
  colorName: z.string().min(1).max(80),
  size: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
  quantity: z.number().int().min(1).max(20).default(1),
  monogram: z.string().max(3).optional(),
});

const patchSchema = z.object({
  id: z.string().min(1).max(80),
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

  const lineId = `line_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const [inserted] = await db
    .insert(schema.cartItems)
    .values({
      id: lineId,
      principalId: principal.id,
      productId: parsed.data.productId,
      colorName: parsed.data.colorName,
      size: parsed.data.size,
      quantity: parsed.data.quantity,
      monogram: parsed.data.monogram?.trim().toUpperCase() || null,
    })
    .returning();

  return NextResponse.json({ item: inserted }, { status: 201 });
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
    await db
      .delete(schema.cartItems)
      .where(
        and(eq(schema.cartItems.id, parsed.data.id), eq(schema.cartItems.principalId, principal.id))
      );
    return NextResponse.json({ deleted: true });
  }

  const [updated] = await db
    .update(schema.cartItems)
    .set({ quantity: parsed.data.quantity, updatedAt: new Date() })
    .where(
      and(eq(schema.cartItems.id, parsed.data.id), eq(schema.cartItems.principalId, principal.id))
    )
    .returning();

  return NextResponse.json({ item: updated ?? null });
}
