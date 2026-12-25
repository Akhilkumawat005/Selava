import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import type { CategorySlug, Product } from "@/types/store";

export async function listPublicCatalog(): Promise<{
  source: "postgres" | "seed-fallback";
  items: Product[];
}> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.archived, false));
      if (rows.length > 0) {
        const cwRows = await db.select().from(schema.productColorways);
        const items: Product[] = rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          name: r.name,
          shortWord: r.shortWord,
          category: r.category as CategorySlug,
          priceUsd: Math.round(r.priceUsdCents / 100),
          priceInr: Math.round(r.priceInrPaise / 100),
          tagline: r.tagline,
          description: r.description,
          fabric: r.fabric,
          gsm: r.gsm,
          origin: r.origin,
          fit: r.fit,
          details: r.details,
          care: r.care,
          isNew: r.isNew,
          isFeaturedHero: r.isFeaturedHero,
          archived: r.archived,
          createdAt: r.createdAt.toISOString(),
          colorways: cwRows
            .filter((cw) => cw.productId === r.id)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((cw) => ({
              name: cw.name,
              hex: cw.hex,
              sku: cw.sku,
              images: cw.images,
              stock: cw.stock,
            })),
        }));
        return { source: "postgres", items };
      }
    } catch {
      return {
        source: "seed-fallback",
        items: SEED_PRODUCTS.filter((p) => !p.archived),
      };
    }
  }

  return {
    source: "seed-fallback",
    items: SEED_PRODUCTS.filter((p) => !p.archived),
  };
}
