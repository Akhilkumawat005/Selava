import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";

const toggleSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  colorName: z.string().trim().min(1).max(80),
});

export async function GET(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  const principal = await getRequestPrincipal(req.headers);
  if (!principal) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const items = await db
    .select()
    .from(schema.wishlistItems)
    .where(eq(schema.wishlistItems.principalId, principal.id));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  const principal = await getRequestPrincipal(req.headers);
  if (!principal) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const parsed = toggleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const deleted = await db
    .delete(schema.wishlistItems)
    .where(
      and(
        eq(schema.wishlistItems.principalId, principal.id),
        eq(schema.wishlistItems.productId, parsed.data.productId)
      )
    )
    .returning({ id: schema.wishlistItems.id });

  if (deleted.length > 0) {
    return NextResponse.json({ saved: false });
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

  try {
    await db.insert(schema.wishlistItems).values({
      id: `wl_${crypto.randomUUID()}`,
      principalId: principal.id,
      productId: parsed.data.productId,
      colorName: parsed.data.colorName,
    });
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (err) {
    const code =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      // Concurrent double-toggle inserted the row already; report saved cleanly.
      return NextResponse.json({ saved: true });
    }
    if (code === "23503") {
      return NextResponse.json({ error: "product_not_found" }, { status: 404 });
    }
    console.error("[SELAVA WISHLIST POST]", err instanceof Error ? err.message : "unknown_error");
    return NextResponse.json({ error: "wishlist_update_failed" }, { status: 500 });
  }
}
