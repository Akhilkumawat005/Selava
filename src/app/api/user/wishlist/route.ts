import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";

const toggleSchema = z.object({
  productId: z.string().min(1).max(80),
  colorName: z.string().min(1).max(80),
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
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(schema.wishlistItems)
    .where(
      and(
        eq(schema.wishlistItems.principalId, principal.id),
        eq(schema.wishlistItems.productId, parsed.data.productId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(schema.wishlistItems)
      .where(eq(schema.wishlistItems.id, existing.id));
    return NextResponse.json({ saved: false });
  }

  await db.insert(schema.wishlistItems).values({
    id: `wl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    principalId: principal.id,
    productId: parsed.data.productId,
    colorName: parsed.data.colorName,
  });

  return NextResponse.json({ saved: true }, { status: 201 });
}
