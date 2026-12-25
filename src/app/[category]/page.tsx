"use client";

import React from "react";
import { useParams, notFound } from "next/navigation";
import { CATEGORIES } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { CatalogListing } from "@/components/catalog/CatalogListing";
import type { CategorySlug } from "@/types/store";

export default function CategoryPage() {
  const params = useParams<{ category: string }>();
  const { products } = useStore();

  const meta = CATEGORIES.find((c) => c.slug === params.category);
  if (!meta) {
    notFound();
  }

  const categoryProducts = products.filter(
    (p) => p.category === (meta.slug as CategorySlug)
  );

  return (
    <CatalogListing
      title="Category"
      headline={meta.headline}
      description={meta.description}
      products={categoryProducts}
      activeCategory={meta.slug}
    />
  );
}
