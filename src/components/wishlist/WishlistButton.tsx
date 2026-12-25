"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/context/StoreContext";
import { cn, prefersReducedMotion } from "@/lib/utils";

interface WishlistButtonProps {
  productId: string;
  productName: string;
  colorName: string;
  variant?: "disc" | "pill";
  className?: string;
}

const SPARKS = Array.from({ length: 8 }).map((_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return {
    x0: `${Math.cos(angle) * 10}px`,
    y0: `${Math.sin(angle) * 10}px`,
    dx: `${Math.cos(angle) * 24}px`,
    dy: `${Math.sin(angle) * 24}px`,
  };
});

export function WishlistButton({
  productId,
  productName,
  colorName,
  variant = "disc",
  className,
}: WishlistButtonProps) {
  const { isWishlisted, toggleWishlist } = useStore();
  const saved = isWishlisted(productId);
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggleWishlist(productId, colorName);
    if (nowSaved) {
      if (!prefersReducedMotion()) {
        setBurstKey((k) => k + 1);
      }
      toast.success(`Saved ${productName} to wishlist`);
    } else {
      toast("Removed from wishlist", {
        action: {
          label: "Undo",
          onClick: () => toggleWishlist(productId, colorName),
        },
      });
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
        className={cn(
          "relative inline-flex h-[60px] w-[60px] items-center justify-center rounded-pill border border-line hover:border-fg text-fg transition-colors active:scale-[0.97] shrink-0",
          saved && "bg-fg text-bg border-fg",
          className
        )}
      >
        <Heart
          key={burstKey}
          className={cn(
            "h-5 w-5",
            saved && "fill-current",
            burstKey > 0 && saved && "animate-pop"
          )}
          strokeWidth={1.75}
        />
        {burstKey > 0 && saved && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
            {SPARKS.map((s, idx) => (
              <span
                key={`${burstKey}-${idx}`}
                className="absolute h-1.5 w-1.5 rounded-full bg-fg animate-spark"
                style={
                  {
                    "--x0": s.x0,
                    "--y0": s.y0,
                    "--dx": s.dx,
                    "--dy": s.dy,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-pill bg-white/95 text-[#111214] shadow-sm transition-transform duration-120 ease-out active:scale-90 hover:scale-105",
        className
      )}
    >
      <Heart
        key={burstKey}
        className={cn(
          "h-[18px] w-[18px]",
          saved && "fill-[#111214]",
          burstKey > 0 && saved && "animate-pop"
        )}
        strokeWidth={1.75}
      />
      {burstKey > 0 && saved && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          {SPARKS.map((s, idx) => (
            <span
              key={`${burstKey}-${idx}`}
              className="absolute h-1.5 w-1.5 rounded-full bg-[#111214] animate-spark"
              style={
                {
                  "--x0": s.x0,
                  "--y0": s.y0,
                  "--dx": s.dx,
                  "--dy": s.dy,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      )}
    </button>
  );
}
