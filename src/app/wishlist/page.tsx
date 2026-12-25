"use client";

import React from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { PieceTile } from "@/components/catalog/PieceTile";
import { useFlip } from "@/hooks/useFlip";
import { buttonClasses } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";

export default function WishlistPage() {
  const { wishlist, products } = useStore();

  const savedProducts = wishlist
    .map((w) => products.find((p) => p.id === w.productId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const gridRef = useFlip<HTMLDivElement>(savedProducts.map((p) => p.id).join(","));

  return (
    <div className="px-4 lg:px-8 pt-6 pb-20">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-10 border-b border-line-soft">
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(190px, 17vw)" }}
        >
          WISHLIST
        </h1>
        <span className="text-lg font-medium text-muted tabular-nums">
          <RollingNumber value={savedProducts.length} /> saved
        </span>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-24 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-pill border border-line-soft flex items-center justify-center mb-5 text-muted">
            <Heart className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <p className="font-display-title text-[34px] text-fg">
            NO SAVED SHIRTS YET
          </p>
          <p className="mt-2 text-sm text-muted max-w-[34ch]">
            Tap the heart on any piece to keep your wardrobe shortlist together.
          </p>
          <Link
            href="/new-in"
            className={buttonClasses({ variant: "primary", className: "mt-6" })}
          >
            Explore collection <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5 sm:gap-y-12"
        >
          {savedProducts.map((product) => (
            <PieceTile key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
