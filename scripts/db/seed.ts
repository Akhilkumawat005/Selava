import "./load-env";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../../src/lib/db/schema";
import { SEED_PRODUCTS } from "../../src/lib/repositories/seed-catalog";

async function main() {
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    console.error("MIGRATION_DATABASE_URL or DATABASE_URL is required.");
    process.exit(1);
  }

  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  try {
    for (const p of SEED_PRODUCTS) {
      await db
        .insert(schema.products)
        .values({
          id: p.id,
          slug: p.slug,
          name: p.name,
          shortWord: p.shortWord,
          category: p.category,
          priceUsdCents: Math.round(p.priceUsd * 100),
          priceInrPaise: Math.round(p.priceInr * 100),
          tagline: p.tagline,
          description: p.description,
          fabric: p.fabric,
          gsm: p.gsm,
          origin: p.origin,
          fit: p.fit,
          details: p.details,
          care: p.care,
          isNew: p.isNew,
          isFeaturedHero: p.isFeaturedHero,
          archived: Boolean(p.archived),
        })
        .onConflictDoNothing({ target: schema.products.id });

      for (let i = 0; i < p.colorways.length; i++) {
        const cw = p.colorways[i];
        await db
          .insert(schema.productColorways)
          .values({
            id: `${p.id}_cw_${i + 1}`,
            productId: p.id,
            name: cw.name,
            hex: cw.hex,
            sku: cw.sku,
            images: cw.images,
            stock: cw.stock,
            sortOrder: i,
          })
          .onConflictDoNothing({ target: schema.productColorways.sku });
      }
    }

    console.log(`Seed complete: ${SEED_PRODUCTS.length} SELAVA shirts synced.`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
