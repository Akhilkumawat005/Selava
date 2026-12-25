"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { CatalogListing } from "@/components/catalog/CatalogListing";

function SearchContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const { products } = useStore();

  return (
    <CatalogListing
      title={q ? `Search results for “${q}”` : "Search"}
      headline={q ? q.toUpperCase() : "SEARCH"}
      description={
        q
          ? "Instant matches across shirt silhouettes, textiles, and shades."
          : "Browse the entire SELAVA catalog or press ⌘K / '/' to jump directly to a piece."
      }
      products={products}
      activeCategory="all"
      initialQuery={q}
    />
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="px-8 py-20 text-sm text-muted">Loading catalog...</div>}>
      <SearchContent />
    </Suspense>
  );
}
