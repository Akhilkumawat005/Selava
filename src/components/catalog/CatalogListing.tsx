"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { LayoutGrid, Grid2X2 } from "lucide-react";
import type { CategorySlug, Product, SizeCode } from "@/types/store";
import { CATEGORIES, SIZES } from "@/constants/store";
import { PieceTile } from "@/components/catalog/PieceTile";
import { useFlip } from "@/hooks/useFlip";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";
import { computeDisplayWordSize, EASE_IN_OUT } from "@/lib/motion";

type SortMode = "featured" | "price_asc" | "price_desc" | "newest";

interface CatalogListingProps {
  title: string;
  headline: string;
  description: string;
  products: Product[];
  activeCategory?: CategorySlug | "all";
  initialQuery?: string;
}

export function CatalogListing({
  title,
  headline,
  description,
  products,
  activeCategory = "all",
  initialQuery = "",
}: CatalogListingProps) {
  const { recentlyViewedIds, products: allLive } = useStore();
  const [cols, setCols] = useState<3 | 4>(3);
  const [sizeFilter, setSizeFilter] = useState<SizeCode | "ALL">("ALL");
  const [sort, setSort] = useState<SortMode>("featured");

  const filtered = useMemo(() => {
    let list = [...products];

    if (initialQuery.trim()) {
      const q = initialQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.colorways.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    if (sizeFilter !== "ALL") {
      list = list.filter((p) =>
        p.colorways.some((cw) => (cw.stock[sizeFilter] ?? 0) > 0)
      );
    }

    if (sort === "price_asc") list.sort((a, b) => a.priceUsd - b.priceUsd);
    else if (sort === "price_desc") list.sort((a, b) => b.priceUsd - a.priceUsd);
    else if (sort === "newest")
      list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

    return list;
  }, [products, initialQuery, sizeFilter, sort]);

  const recentPieces = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => allLive.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [recentlyViewedIds, allLive]
  );

  const flipKey = `${cols}-${sizeFilter}-${sort}-${filtered.map((p) => p.id).join(",")}`;
  const gridRef = useFlip<HTMLDivElement>(flipKey);

  return (
    <div className="px-4 lg:px-8 pt-6 pb-16">
      <div className="pb-10 border-b border-line-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
          {title} · {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
        </p>
        <h1
          className="font-display-condensed text-fg break-words"
          style={{ fontSize: computeDisplayWordSize(headline, 210, 17) }}
        >
          {headline}
        </h1>
        <p className="mt-4 max-w-[60ch] text-[15px] text-muted leading-relaxed">
          {description}
        </p>
      </div>

      {/* Category strip + Sliding Size Filter + Sort + Sliding Density Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-6 border-b border-line-soft">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <Link
            href="/new-in"
            className={cn(
              "h-10 inline-flex items-center rounded-pill px-4 text-sm font-medium shrink-0 transition-colors",
              activeCategory === "all"
                ? "bg-fg text-bg"
                : "border border-line-soft text-fg hover:border-fg"
            )}
          >
            All
          </Link>
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/${cat.slug}`}
              className={cn(
                "h-10 inline-flex items-center rounded-pill px-4 text-sm font-medium shrink-0 transition-colors",
                activeCategory === cat.slug
                  ? "bg-fg text-bg"
                  : "border border-line-soft text-fg hover:border-fg"
              )}
            >
              {cat.shortLabel}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Size filter pills with sliding ink capsule */}
          <div className="inline-flex items-center gap-0.5 rounded-pill border border-line-soft p-1 overflow-x-auto max-w-full">
            {(["ALL", ...SIZES] as const).map((sz) => {
              const active = sizeFilter === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeFilter(sz)}
                  className={cn(
                    "relative h-8 rounded-pill px-3 text-xs font-semibold transition-colors whitespace-nowrap",
                    active ? "text-bg" : "text-fg hover:bg-card"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-size-capsule"
                      transition={{ duration: 0.24, ease: EASE_IN_OUT }}
                      className="absolute inset-0 rounded-pill bg-fg -z-0"
                    />
                  )}
                  <span className="relative z-10">{sz === "ALL" ? "All sizes" : sz}</span>
                </button>
              );
            })}
          </div>

          <label className="relative inline-flex items-center">
            <span className="sr-only">Sort shirts</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="h-10 rounded-pill border border-line-soft bg-field px-4 py-0 text-xs font-semibold text-fg focus:border-fg focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
            </select>
          </label>

          {/* 3 / 4 column sliding density switch */}
          <div
            className="hidden lg:inline-flex items-center rounded-pill border border-line-soft p-1"
            role="group"
            aria-label="Grid density"
          >
            {([3, 4] as const).map((n) => {
              const active = cols === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCols(n)}
                  aria-pressed={active}
                  aria-label={`${n} columns`}
                  className={cn(
                    "relative h-8 w-10 inline-flex items-center justify-center rounded-pill transition-colors",
                    active ? "text-bg" : "text-fg hover:bg-card"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="grid-density-capsule"
                      transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                      className="absolute inset-0 rounded-pill bg-fg"
                    />
                  )}
                  <span className="relative z-10">
                    {n === 3 ? (
                      <Grid2X2 className="h-4 w-4" />
                    ) : (
                      <LayoutGrid className="h-4 w-4" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gliding FLIP product grid */}
      {filtered.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display-title text-[36px] text-fg">NO SHIRTS FOUND</p>
          <p className="mt-2 text-sm text-muted">
            Clear your size filter or explore another silhouette.
          </p>
          <button
            type="button"
            onClick={() => setSizeFilter("ALL")}
            className="mt-6 h-11 rounded-pill bg-fg px-6 text-sm font-semibold text-bg hover:bg-hover transition-colors"
          >
            Show all sizes
          </button>
        </div>
      ) : (
        <div
          ref={gridRef}
          className={cn(
            "mt-8 grid grid-cols-2 gap-x-2.5 gap-y-8 sm:gap-x-5 sm:gap-y-12",
            cols === 3 ? "lg:grid-cols-3 lg:gap-x-7" : "lg:grid-cols-4 lg:gap-x-6"
          )}
        >
          {filtered.map((product) => (
            <PieceTile
              key={product.id}
              product={product}
              preferredSize={sizeFilter !== "ALL" ? sizeFilter : undefined}
            />
          ))}
        </div>
      )}

      {/* Recently Viewed Rail */}
      {recentPieces.length > 0 && activeCategory === "all" && !initialQuery && (
        <section className="mt-24 pt-12 border-t border-line-soft">
          <h2
            className="font-display-condensed text-fg mb-8"
            style={{ fontSize: "min(84px, 9vw)" }}
          >
            RECENTLY VIEWED
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5">
            {recentPieces.map((p) => (
              <PieceTile key={`recent-${p.id}`} product={p} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
