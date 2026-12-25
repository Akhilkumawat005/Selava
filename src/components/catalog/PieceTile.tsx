"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { Product, SizeCode } from "@/types/store";
import { SIZES, formatMoney } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { flyToBag } from "@/lib/fly-to-bag";
import { cn } from "@/lib/utils";

interface PieceTileProps {
  product: Product;
  compact?: boolean;
  preferredSize?: SizeCode;
}

export function PieceTile({ product, compact = false, preferredSize }: PieceTileProps) {
  const { currency, addToCart, setBagOpen } = useStore();
  const [hoveredSize, setHoveredSize] = useState<SizeCode | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);

  const preferredIdx = preferredSize
    ? Math.max(
        0,
        product.colorways.findIndex((cw) => (cw.stock[preferredSize] ?? 0) > 0)
      )
    : 0;
  const [colorIdx, setColorIdx] = useState(preferredIdx);

  useEffect(() => {
    setColorIdx(preferredIdx);
  }, [preferredIdx]);

  const activeColorway = product.colorways[colorIdx] ?? product.colorways[0];
  const primaryImage = activeColorway?.images[0];
  const alternateImage =
    activeColorway?.images[1] ??
    product.colorways.find((cw) => cw.name !== activeColorway.name)?.images[0];

  const handleQuickAdd = (e: React.MouseEvent, size: SizeCode) => {
    e.preventDefault();
    e.stopPropagation();
    const stock = activeColorway.stock[size] ?? 0;
    if (stock <= 0) return;

    const line = addToCart(product.id, activeColorway.name, size, 1);
    if (line) {
      flyToBag(photoRef.current, primaryImage);
      toast.success(`Added ${product.name} (${size}) to bag`);
      window.setTimeout(() => setBagOpen(true), 380);
    }
  };

  return (
    <article
      data-flip-id={product.id}
      className="group/piece flex flex-col gap-3 min-w-0"
    >
      <div
        ref={photoRef}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-photo bg-photo"
      >
        <Link
          href={`/${product.category}/${product.slug}?variant=${encodeURIComponent(activeColorway.name)}`}
          className="block h-full w-full focus-visible:outline-none"
          aria-label={`View ${product.name} in ${activeColorway.name}`}
        >
          {primaryImage && (
            <img
              key={primaryImage}
              src={primaryImage}
              alt={`${product.name} — ${activeColorway.name}`}
              decoding="async"
              className="h-full w-full object-cover object-center animate-swap"
            />
          )}

          {alternateImage && (
            <img
              src={alternateImage}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="card-sheet-img absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
        </Link>

        {product.isNew && (
          <span className="pointer-events-none absolute left-3 top-3 photo-glass rounded-pill px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]">
            New
          </span>
        )}

        <div className="absolute right-3 top-3 z-10">
          <WishlistButton
            productId={product.id}
            productName={product.name}
            colorName={activeColorway.name}
          />
        </div>

        {!compact && (
          <div className="card-quick-add hidden sm:flex absolute bottom-3 left-3 right-3 z-10 photo-glass rounded-pill p-1 items-center justify-between gap-0.5">
            {SIZES.map((size) => {
              const inStock = (activeColorway.stock[size] ?? 0) > 0;
              const active = hoveredSize === size && inStock;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={!inStock}
                  onMouseEnter={() => setHoveredSize(size)}
                  onMouseLeave={() => setHoveredSize(null)}
                  onFocus={() => setHoveredSize(size)}
                  onBlur={() => setHoveredSize(null)}
                  onClick={(e) => handleQuickAdd(e, size)}
                  aria-label={
                    inStock
                      ? `Quick add ${product.name} size ${size}`
                      : `Size ${size} out of stock`
                  }
                  className={cn(
                    "flex-1 h-9 rounded-pill text-[12px] font-semibold transition-all duration-180 ease-out",
                    inStock
                      ? active
                        ? "bg-[#111214] text-[#E4E7EA]"
                        : "text-[#111214] hover:bg-[#111214]/10"
                      : "text-[#111214]/35 line-through cursor-not-allowed"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Caption + live inline color swatch selector */}
      <div className="flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0 flex flex-col gap-1">
          <Link
            href={`/${product.category}/${product.slug}?variant=${encodeURIComponent(activeColorway.name)}`}
            className="block text-[15px] font-medium text-fg leading-snug truncate"
          >
            {product.name}
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-muted truncate capitalize">
              {product.category} · {activeColorway.name}
            </span>
          </div>
          {product.colorways.length > 1 && (
            <div className="flex items-center gap-1.5 pt-0.5" role="group" aria-label={`Colorways for ${product.name}`}>
              {product.colorways.map((cw, idx) => {
                const selected = idx === colorIdx;
                return (
                  <button
                    key={cw.name}
                    type="button"
                    onClick={() => setColorIdx(idx)}
                    title={cw.name}
                    aria-label={`Preview ${cw.name}`}
                    aria-pressed={selected}
                    className={cn(
                      "h-4 w-4 rounded-full border transition-transform",
                      selected
                        ? "border-fg ring-2 ring-fg/25 ring-offset-1 ring-offset-bg scale-105"
                        : "border-line hover:scale-110"
                    )}
                    style={{ backgroundColor: cw.hex }}
                  />
                );
              })}
            </div>
          )}
        </div>
        <span className="text-[15px] font-medium text-fg tabular-nums shrink-0">
          {formatMoney(product.priceUsd, product.priceInr, currency)}
        </span>
      </div>
    </article>
  );
}
