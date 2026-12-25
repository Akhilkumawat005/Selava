import type { MetadataRoute } from "next";
import { CATEGORIES, HELP_TOPICS } from "@/constants/store";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const now = new Date();

  const staticRoutes = ["", "/new-in", "/portfolio", "/search"].map((path) => ({
    url: `${origin}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const categoryRoutes = CATEGORIES.map((c) => ({
    url: `${origin}/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const productRoutes = SEED_PRODUCTS.map((p) => ({
    url: `${origin}/${p.category}/${p.slug}`,
    lastModified: new Date(p.createdAt),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const helpRoutes = Object.keys(HELP_TOPICS).map((topic) => ({
    url: `${origin}/help/${topic}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.4,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...helpRoutes];
}
