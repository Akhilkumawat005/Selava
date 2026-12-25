"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import type { Product, SizeCode } from "@/types/store";
import { SIZES, formatMoney } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/motion";
import { flyToBag } from "@/lib/fly-to-bag";
import { buttonClasses } from "@/components/ui/Button";
import { cn, prefersReducedMotion } from "@/lib/utils";

const ROTATE_MS = 6500;

interface HeroDeckProps {
  pieces: Product[];
}

export function HeroDeck({ pieces }: HeroDeckProps) {
  const { currency, addToCart, setBagOpen } = useStore();
  const [index, setIndex] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [pausedByHover, setPausedByHover] = useState(false);
  const [selectedSize, setSelectedSize] = useState<SizeCode>("M");
  const [progressKey, setProgressKey] = useState(0);
  const [reduced, setReduced] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const frontPhotoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setReduced(prefersReducedMotion());
  }, []);

  const total = pieces.length;
  const safeIdx = index % total;
  const activePiece = pieces[safeIdx];
  const activeCw =
    activePiece?.colorways[colorIdx] ?? activePiece?.colorways[0];

  const selectPiece = useCallback(
    (nextIdx: number, manual = true) => {
      if (manual) setAutoPlay(false);
      setIndex(((nextIdx % total) + total) % total);
      setColorIdx(0);
      setProgressKey((k) => k + 1);
    },
    [total]
  );

  // Pick a sensible available size when switching shirts/colorways
  useEffect(() => {
    if (!activeCw) return;
    if ((activeCw.stock[selectedSize] ?? 0) <= 0) {
      const preferred: SizeCode[] = ["M", "L", "S", "XL", "XS", "XXL"];
      const fallback = preferred.find((s) => (activeCw.stock[s] ?? 0) > 0) ?? "M";
      setSelectedSize(fallback);
    }
  }, [activeCw, selectedSize]);

  // Auto-rotation timer honoring reduced motion & hover/focus pause
  useEffect(() => {
    if (!autoPlay || pausedByHover || reduced || total <= 1) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      selectPiece(safeIdx + 1, false);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [autoPlay, pausedByHover, reduced, total, safeIdx, selectPiece, progressKey]);

  if (!activePiece || !activeCw) return null;

  const handleQuickAdd = () => {
    const inStock = (activeCw.stock[selectedSize] ?? 0) > 0;
    const chosen = inStock
      ? selectedSize
      : SIZES.find((s) => (activeCw.stock[s] ?? 0) > 0) ?? "M";
    setAutoPlay(false);
    const added = addToCart(activePiece.id, activeCw.name, chosen, 1);
    if (added) {
      flyToBag(frontPhotoRef.current, activeCw.images[0]);
      toast.success(`Added ${activePiece.name} (${chosen}) to bag`);
      window.setTimeout(() => setBagOpen(true), 380);
    }
  };

  // Show front + next 2 fanned right
  const deckItems = [0, 1, 2].map((offset) => ({
    offset,
    pieceIdx: (safeIdx + offset) % total,
    piece: pieces[(safeIdx + offset) % total],
  }));

  // Compute safe edge-to-edge display size so EVERY character fits horizontally & vertically
  const wordLen = Math.max(activePiece.shortWord.length, 5);
  const wordFontSize = `clamp(58px, ${Math.min(18, Math.round(115 / (wordLen * 0.62))).toFixed(1)}vw, 190px)`;

  return (
    <section
      aria-label="Featured shirting showcase"
      className="relative w-full overflow-x-clip px-4 lg:px-8 pt-2 pb-6 lg:pb-8 lg:min-h-[calc(100dvh-76px)] flex flex-col justify-between gap-4 lg:gap-5"
      onMouseEnter={() => setPausedByHover(true)}
      onMouseLeave={() => setPausedByHover(false)}
    >
      {/* ZONE 1: Unobstructed Full-Width Editorial Masthead (ZERO photo overlap over letters!) */}
      <div className="flex flex-col gap-2 border-b border-line-soft pb-3 lg:pb-4">
        <div className="flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          <div className="flex items-center gap-2.5">
            <span>Collection 01</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-fg">
              {String(safeIdx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2.5">
            <span className="capitalize">{activePiece.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activePiece.gsm} GSM</span>
            <span aria-hidden="true">·</span>
            <span className="text-fg">{activeCw.name}</span>
          </div>
        </div>

        {/* 100% legible giant condensed display word — zero clipping, zero overlap */}
        <div className="w-full overflow-hidden py-1">
          <AnimatePresence mode="wait">
            <motion.h1
              key={activePiece.id}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16 }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
              className="font-display-condensed text-fg text-center lg:text-left whitespace-nowrap select-none"
              style={{
                fontSize: wordFontSize,
                lineHeight: 0.88,
                paddingBottom: "0.04em",
              }}
            >
              {activePiece.shortWord}
            </motion.h1>
          </AnimatePresence>
        </div>
      </div>

      {/* ZONE 2: Balanced 12-Col Hero Stage (Left Editorial Spec & Buy / Right Fanned Shirt Deck) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center flex-1">
        {/* Left 5 cols: Piece Details, Live Swatch Picker, Sliding Sizes & Controls */}
        <div className="lg:col-span-5 order-2 lg:order-1 flex flex-col justify-between gap-6 lg:h-full lg:py-2">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <Link
                href={`/${activePiece.category}/${activePiece.slug}?variant=${encodeURIComponent(activeCw.name)}`}
                className="font-display-title text-[30px] sm:text-[38px] text-fg hover:opacity-75 transition-opacity leading-[0.95]"
              >
                {activePiece.name}
              </Link>
              <span className="text-[22px] font-medium text-fg tabular-nums shrink-0">
                {formatMoney(activePiece.priceUsd, activePiece.priceInr, currency)}
              </span>
            </div>

            <p className="text-[14px] sm:text-[15px] text-muted leading-relaxed max-w-[46ch]">
              {activePiece.tagline}
            </p>

            {/* Quick specs row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted border-y border-line-soft py-3">
              <span>
                Cloth: <strong className="text-fg font-medium">{activePiece.fabric}</strong>
              </span>
              <span>
                Fit: <strong className="text-fg font-medium">{activePiece.fit}</strong>
              </span>
            </div>

            {/* Live Hero Colorway Swatches */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted">
                Colorway — <strong className="text-fg font-semibold">{activeCw.name}</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {activePiece.colorways.map((cw, idx) => {
                  const selected = idx === colorIdx;
                  return (
                    <button
                      key={cw.name}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        setColorIdx(idx);
                      }}
                      className={cn(
                        "inline-flex h-9 items-center gap-2 rounded-pill border px-3 text-xs font-medium transition-colors",
                        selected
                          ? "border-fg bg-card text-fg"
                          : "border-line-soft text-muted hover:border-line hover:text-fg"
                      )}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-fg/25 shrink-0"
                        style={{ backgroundColor: cw.hex }}
                      />
                      {cw.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliding Size Pills + Buy CTA */}
            <div className="flex flex-col gap-3 pt-1">
              <div className="inline-flex w-fit items-center rounded-pill border border-line bg-bg/70 p-0.5">
                {(["XS", "S", "M", "L", "XL"] as SizeCode[]).map((sz) => {
                  const stock = activeCw.stock[sz] ?? 0;
                  const active = selectedSize === sz && stock > 0;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={stock <= 0}
                      onClick={() => {
                        setAutoPlay(false);
                        setSelectedSize(sz);
                      }}
                      className={cn(
                        "relative h-10 w-11 rounded-pill text-xs font-semibold transition-colors",
                        stock <= 0
                          ? "text-muted line-through opacity-35 cursor-not-allowed"
                          : active
                          ? "text-bg"
                          : "text-fg hover:bg-card"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-size-capsule"
                          transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                          className="absolute inset-0 rounded-pill bg-fg"
                        />
                      )}
                      <span className="relative z-10">{sz}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  className={buttonClasses({ variant: "primary", size: "md", className: "px-7" })}
                >
                  Add {selectedSize} to bag
                </button>
                <Link
                  href={`/${activePiece.category}/${activePiece.slug}?variant=${encodeURIComponent(activeCw.name)}`}
                  className={buttonClasses({ variant: "secondary", size: "md", className: "px-5" })}
                >
                  View details <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Deck Controls: Prev / Progress Ring / Next / Dot Indicators */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-soft">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose featured shirt">
              {pieces.map((p, i) => {
                const isCurrent = i === safeIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Show ${p.name}`}
                    onClick={() => selectPiece(i, true)}
                    className={cn(
                      "h-2 rounded-pill transition-all duration-300",
                      isCurrent ? "w-8 bg-fg" : "w-2 bg-line hover:bg-fg/60"
                    )}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {!reduced && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay((prev) => !prev);
                    setProgressKey((k) => k + 1);
                  }}
                  aria-label={autoPlay ? "Pause rotation" : "Resume rotation"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-pill border border-line text-fg hover:border-fg transition-colors"
                >
                  {autoPlay ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => selectPiece(safeIdx - 1, true)}
                aria-label="Previous shirt"
                className="inline-flex h-10 w-10 items-center justify-center rounded-pill border border-line text-fg hover:border-fg hover:bg-card transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => selectPiece(safeIdx + 1, true)}
                aria-label="Next shirt"
                className="inline-flex h-10 items-center gap-2 rounded-pill border border-line px-4 text-xs font-semibold text-fg hover:border-fg hover:bg-card transition-colors"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right 7 cols: Clean Fanned 3-Card Photo Deck (never blocks the headline!) */}
        <div
          className="lg:col-span-7 order-1 lg:order-2 flex items-center justify-center lg:justify-start lg:pl-8"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            touchStartX.current = null;
            if (delta < -45) selectPiece(safeIdx + 1, true);
            else if (delta > 45) selectPiece(safeIdx - 1, true);
          }}
        >
          <div className="relative w-[250px] sm:w-[320px] lg:w-[min(360px,28vw)] aspect-[3/4]">
            {[...deckItems].reverse().map(({ offset, pieceIdx, piece }) => {
              const isFront = offset === 0;
              const img = isFront
                ? activeCw.images[0]
                : piece.colorways[0]?.images[0];
              const transform =
                offset === 0
                  ? "translate3d(0, 0, 0) rotate(0deg) scale(1)"
                  : offset === 1
                  ? "translate3d(44%, 4%, 0) rotate(5deg) scale(0.9)"
                  : "translate3d(82%, 9%, 0) rotate(10deg) scale(0.8)";

              return (
                <div
                  key={piece.id}
                  ref={isFront ? frontPhotoRef : undefined}
                  style={{
                    transform,
                    zIndex: 30 - offset * 10,
                    opacity: offset === 2 ? 0.65 : 1,
                    transition:
                      "transform 520ms cubic-bezier(0.23, 1, 0.32, 1), opacity 400ms ease",
                    boxShadow: isFront
                      ? "var(--shadow-hero)"
                      : "0 20px 45px rgba(0,0,0,0.16)",
                  }}
                  className={cn(
                    "absolute inset-0 overflow-hidden rounded-photo-lg bg-photo select-none",
                    !isFront && "hidden sm:block"
                  )}
                >
                  {isFront ? (
                    <Link
                      href={`/${piece.category}/${piece.slug}?variant=${encodeURIComponent(activeCw.name)}`}
                      className="group relative block h-full w-full"
                      aria-label={`Open ${piece.name}`}
                    >
                      <img
                        key={img}
                        src={img}
                        alt={`${piece.name} — ${activeCw.name}`}
                        className="h-full w-full object-cover object-center animate-swap"
                      />
                      <span className="photo-glass absolute left-4 top-4 rounded-pill px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] tabular-nums">
                        {String(safeIdx + 1).padStart(2, "0")} · {piece.shortWord}
                      </span>
                      <span className="photo-glass absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-pill px-3.5 h-9 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                        Open piece <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectPiece(pieceIdx, true)}
                      aria-label={`Switch hero to ${piece.name}`}
                      className="group relative block h-full w-full cursor-pointer text-left focus-visible:outline-none"
                    >
                      <img
                        src={img}
                        alt={piece.name}
                        className="h-full w-full object-cover object-center"
                      />
                      {/* Subtle side-card name pill so clicking next shirt is unmistakable */}
                      <span className="photo-glass absolute left-3 top-3 rounded-pill px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em]">
                        {String(pieceIdx + 1).padStart(2, "0")} · {piece.shortWord}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
