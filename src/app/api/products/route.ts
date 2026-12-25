import { NextRequest, NextResponse } from "next/server";
import { listPublicCatalog } from "@/lib/repositories/db-catalog";
import type { SizeCode } from "@/types/store";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const size = searchParams.get("size") as SizeCode | null;
  const q = searchParams.get("q")?.trim().toLowerCase();

  const { source, items: allItems } = await listPublicCatalog();
  let items = allItems;

  if (category && category !== "all") {
    items = items.filter((p) => p.category === category);
  }

  if (size) {
    items = items.filter((p) =>
      p.colorways.some((cw) => (cw.stock[size] ?? 0) > 0)
    );
  }

  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.colorways.some((c) => c.name.toLowerCase().includes(q))
    );
  }

  return NextResponse.json({
    source,
    count: items.length,
    items,
  });
}
