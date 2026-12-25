"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  PenTool,
  Ruler,
  ShieldCheck,
  Truck,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import type { Product, SizeCode } from "@/types/store";
import {
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
  SIZES,
  SIZE_CHART,
  formatMoney,
} from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { EASE_IN_OUT, fitProductTitleSize } from "@/lib/motion";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { PieceTile } from "@/components/catalog/PieceTile";
import { PhotoViewer } from "@/components/product/PhotoViewer";
import { SizeRecommender } from "@/components/product/SizeRecommender";
import { Button } from "@/components/ui/Button";
import { flyToBag } from "@/lib/fly-to-bag";
import { cn } from "@/lib/utils";

interface ProductViewProps {
  product: Product;
  initialVariant?: string;
}

export function ProductView({ product, initialVariant }: ProductViewProps) {
  const {
    currency,
    products,
    addToCart,
    setBagOpen,
    recentlyViewedIds,
    markViewed,
  } = useStore();

  useEffect(() => {
    markViewed(product.id);
  }, [product.id, markViewed]);

  const initialColorIdx = useMemo(() => {
    if (!initialVariant) return 0;
    const found = product.colorways.findIndex(
      (c) => c.name.toLowerCase() === initialVariant.toLowerCase()
    );
    return found >= 0 ? found : 0;
  }, [product, initialVariant]);

  const [colorIdx, setColorIdx] = useState(initialColorIdx);
  const colorway = product.colorways[colorIdx] ?? product.colorways[0];

  // Default to M (most common size), falling back gracefully if out of stock
  const defaultSize = useMemo(() => {
    const order: SizeCode[] = ["M", "L", "S", "XL", "XS", "XXL"];
    return order.find((s) => (colorway.stock[s] ?? 0) > 0) ?? "M";
  }, [colorway]);

  const [selectedSize, setSelectedSize] = useState<SizeCode>(defaultSize);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [monogramOpen, setMonogramOpen] = useState(false);
  const [monogram, setMonogram] = useState("");
  const [viewerOpen, setViewerOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>("details");
  const mainPhotoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveImgIdx(0);
    if ((colorway.stock[selectedSize] ?? 0) <= 0) {
      setSelectedSize(defaultSize);
    }
  }, [colorIdx, colorway, selectedSize, defaultSize]);

  const selectedStock = colorway.stock[selectedSize] ?? 0;
  const cleanMonogram = monogram.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
  const unitPriceUsd = product.priceUsd + (cleanMonogram ? MONOGRAM_FEE_USD : 0);
  const unitPriceInr = product.priceInr + (cleanMonogram ? MONOGRAM_FEE_INR : 0);
  const activeImage = colorway.images[activeImgIdx] ?? colorway.images[0];

  const related = useMemo(() => {
    const others = products.filter((p) => p.id !== product.id);
    const cross = others.filter((p) => p.category !== product.category);
    return [...cross, ...others].slice(0, 4);
  }, [products, product]);

  const recentOthers = useMemo(
    () =>
      recentlyViewedIds
        .filter((id) => id !== product.id)
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [recentlyViewedIds, products, product.id]
  );

  const handleAdd = () => {
    if (selectedStock <= 0) return;
    const line = addToCart(
      product.id,
      colorway.name,
      selectedSize,
      1,
      cleanMonogram || undefined
    );
    if (line) {
      flyToBag(mainPhotoRef.current, activeImage);
      toast.success(
        cleanMonogram
          ? `Added ${product.name} (${selectedSize}, monogram ${cleanMonogram}) to bag`
          : `Added ${product.name} (${selectedSize}) to bag`
      );
      window.setTimeout(() => setBagOpen(true), 380);
    }
  };

  return (
    <div
      className="px-4 lg:px-8 pt-3 lg:pt-4 pb-28 lg:pb-20"
      style={{ ["--cta-clearance" as string]: "76px" }}
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-fg">Home</Link>
        <span>/</span>
        <Link href={`/${product.category}`} className="capitalize hover:text-fg">
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-fg truncate">{product.name}</span>
      </nav>

      {/* Main 12-Col Above-the-Fold Fitting Room Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
        {/* Left 7 cols: Interactive Photo Gallery with Side Thumbnails & Counter */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3">
          {colorway.images.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 sm:w-[76px] shrink-0 overflow-x-auto sm:overflow-visible">
              {colorway.images.map((src, idx) => {
                const selected = idx === activeImgIdx;
                return (
                  <button
                    key={`${colorway.name}-thumb-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={cn(
                      "h-20 w-16 sm:h-24 sm:w-full overflow-hidden rounded-[14px] bg-photo border-2 transition-all shrink-0",
                      selected
                        ? "border-fg opacity-100"
                        : "border-transparent opacity-65 hover:opacity-100"
                    )}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Primary Framed Stage (sized cleanly to fit viewport height!) */}
          <div
            ref={mainPhotoRef}
            className="relative flex-1 overflow-hidden rounded-photo-lg bg-photo aspect-[3/4] lg:aspect-auto lg:h-[min(700px,calc(100dvh-132px))]"
          >
            <button
              type="button"
              onClick={() => setViewerOpen(true)}
              aria-label={`Open full-screen photo viewer for ${product.name}`}
              className="group block h-full w-full focus-visible:outline-none cursor-zoom-in"
            >
              <img
                key={activeImage}
                src={activeImage}
                alt={`${product.name} in ${colorway.name} — view ${activeImgIdx + 1}`}
                className="h-full w-full object-cover object-center animate-swap"
              />
            </button>

            {/* Top-left photo count + piece code pill */}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
              <span className="photo-glass rounded-pill px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]">
                {product.shortWord}
              </span>
              {colorway.images.length > 1 && (
                <span className="photo-glass rounded-pill px-3 py-1 text-[11px] font-semibold tabular-nums">
                  {activeImgIdx + 1} / {colorway.images.length}
                </span>
              )}
            </div>

            {/* Bottom-right Zoom pill */}
            <button
              type="button"
              onClick={() => setViewerOpen(true)}
              className="photo-glass absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-pill px-3.5 h-9 text-xs font-semibold hover:bg-white transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Zoom
            </button>

            {/* Prev / Next arrows inside gallery stage */}
            {colorway.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImgIdx(
                      (i) => (i - 1 + colorway.images.length) % colorway.images.length
                    )
                  }
                  aria-label="Previous photo"
                  className="photo-glass absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 inline-flex items-center justify-center rounded-pill hover:bg-white transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImgIdx((i) => (i + 1) % colorway.images.length)
                  }
                  aria-label="Next photo"
                  className="photo-glass absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 inline-flex items-center justify-center rounded-pill hover:bg-white transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right 5 cols: Tight, Balanced Buy Column (Complete Description Fits Above the Fold!) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              <span>{product.category} · {product.gsm} GSM · {product.origin}</span>
              <span className="tabular-nums">{colorway.sku}</span>
            </div>

            <h1
              className="font-display-condensed text-fg"
              style={{ fontSize: fitProductTitleSize(product.name), lineHeight: 0.88 }}
            >
              {product.name}
            </h1>

            <div className="flex items-baseline justify-between gap-4 pt-1">
              <span className="text-[24px] font-medium text-fg tabular-nums">
                {formatMoney(unitPriceUsd, unitPriceInr, currency)}
              </span>
              <span className="text-xs text-muted">
                {selectedStock === 0
                  ? "Out of stock"
                  : selectedStock <= 3
                  ? `Only ${selectedStock} left in ${selectedSize}`
                  : "In stock — ready to dispatch"}
              </span>
            </div>
          </div>

          {/* Balanced Colorway Row — 3 cols when 3 colorways, 2 cols when 2 (ZERO orphan hole!) */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-medium text-muted">
              Color — <strong className="text-fg font-semibold">{colorway.name}</strong>
            </span>
            <div
              className={cn(
                "grid gap-2",
                product.colorways.length >= 3 ? "grid-cols-3" : "grid-cols-2"
              )}
            >
              {product.colorways.map((cw, idx) => {
                const selected = idx === colorIdx;
                const totalStock = Object.values(cw.stock).reduce((a, b) => a + b, 0);
                return (
                  <button
                    key={cw.name}
                    type="button"
                    onClick={() => setColorIdx(idx)}
                    className={cn(
                      "flex items-center gap-2 rounded-[16px] p-1.5 text-left transition-all border",
                      selected
                        ? "border-fg bg-card"
                        : "border-line-soft hover:border-line"
                    )}
                  >
                    <div className="h-12 w-9 overflow-hidden rounded-[10px] bg-photo shrink-0">
                      <img src={cw.images[0]} alt="" className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-fg/25 shrink-0"
                          style={{ backgroundColor: cw.hex }}
                        />
                        <span className="text-xs font-medium text-fg truncate">
                          {cw.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted tabular-nums">
                        {totalStock} left
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliding Capsule Size Picker (defaults to M!) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-muted">
                Size — <strong className="text-fg font-semibold">{product.fit}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fg underline underline-offset-4"
              >
                <Ruler className="h-3.5 w-3.5" /> Find my size &amp; chart
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Choose size">
              {SIZES.map((sz) => {
                const stock = colorway.stock[sz] ?? 0;
                const active = selectedSize === sz && stock > 0;
                return (
                  <button
                    key={sz}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={stock <= 0}
                    onClick={() => setSelectedSize(sz)}
                    className={cn(
                      "relative h-[46px] rounded-pill text-sm font-semibold transition-colors active:scale-[0.96]",
                      stock <= 0
                        ? "border border-dashed border-line text-muted line-through opacity-45 cursor-not-allowed"
                        : active
                        ? "text-bg"
                        : "border border-line text-fg hover:border-fg"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="pdp-size-capsule"
                        transition={{ duration: 0.24, ease: EASE_IN_OUT }}
                        className="absolute inset-0 rounded-pill bg-fg"
                      />
                    )}
                    <span className="relative z-10">{sz}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Bespoke Cuff Monogram */}
          <div className="rounded-[18px] border border-line-soft px-4 py-2.5">
            <button
              type="button"
              onClick={() => setMonogramOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
              aria-expanded={monogramOpen}
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-fg">
                <PenTool className="h-3.5 w-3.5" /> Add Cuff Monogram (+
                {formatMoney(MONOGRAM_FEE_USD, MONOGRAM_FEE_INR, currency)})
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-muted transition-transform",
                  monogramOpen && "rotate-180"
                )}
              />
            </button>

            {monogramOpen && (
              <div className="mt-2.5 pt-2.5 border-t border-line-soft flex items-center gap-3">
                <input
                  type="text"
                  maxLength={3}
                  value={monogram}
                  onChange={(e) =>
                    setMonogram(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))
                  }
                  placeholder="AK"
                  aria-label="Monogram initials (up to 3 letters)"
                  className="h-10 w-20 rounded-field bg-field px-2 text-center font-display-title text-lg tracking-widest uppercase text-fg border border-line-soft focus:border-fg focus:outline-none"
                />
                <div className="text-xs text-muted leading-relaxed">
                  {cleanMonogram ? (
                    <span>
                      Embroidered on left cuff:{" "}
                      <strong className="text-fg tracking-widest">{cleanMonogram}</strong>
                    </span>
                  ) : (
                    <span>Up to 3 letters. Tonal thread (+1 atelier day).</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary Buy Row */}
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              size="lg"
              disabled={selectedStock <= 0}
              onClick={handleAdd}
              className="flex-1 h-[54px]"
            >
              {selectedStock <= 0
                ? "Out of stock"
                : `Add ${selectedSize} to bag — ${formatMoney(
                    unitPriceUsd,
                    unitPriceInr,
                    currency
                  )}`}
            </Button>

            <WishlistButton
              productId={product.id}
              productName={product.name}
              colorName={colorway.name}
              variant="pill"
              className="h-[54px] w-[54px]"
            />
          </div>

          {/* Full Unclipped Description */}
          <p className="text-[14px] text-fg/90 leading-relaxed max-w-[60ch]">
            {product.description}
          </p>

          {/* Compact Trust Strip */}
          <div className="grid grid-cols-3 gap-2 py-3 border-y border-line-soft text-[11px] sm:text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 shrink-0 text-fg" strokeWidth={1.6} />
              <span>Free over $150</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Undo2 className="h-3.5 w-3.5 shrink-0 text-fg" strokeWidth={1.6} />
              <span>30-day exchanges</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-fg" strokeWidth={1.6} />
              <span>22 SPI French seam</span>
            </div>
          </div>

          {/* Construction / Fabric / Care Accordions */}
          <div className="divide-y divide-line-soft">
            {[
              { id: "details", label: "Construction & Details", items: product.details },
              {
                id: "fabric",
                label: "Fabric & Origin",
                items: [
                  `Textile: ${product.fabric}`,
                  `Weight: ${product.gsm} GSM`,
                  `Mill / Origin: ${product.origin}`,
                  `Silhouette: ${product.fit}`,
                ],
              },
              { id: "care", label: "Care Instructions", items: product.care },
            ].map((sec) => {
              const isOpen = openAccordion === sec.id;
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(isOpen ? "" : sec.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between py-3.5 text-left text-[14px] font-medium text-fg"
                  >
                    <span>{sec.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <ul className="pb-3.5 flex flex-col gap-1.5 text-xs sm:text-sm text-muted">
                      {sec.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-fg">·</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Wear it with */}
      {related.length > 0 && (
        <section className="mt-24 pt-12 border-t border-line-soft">
          <div className="flex items-end justify-between mb-8 gap-4">
            <h2
              className="font-display-condensed text-fg"
              style={{ fontSize: "min(104px, 10vw)" }}
            >
              WEAR IT WITH
            </h2>
            <Link
              href="/new-in"
              className="text-sm font-medium text-fg underline underline-offset-4 shrink-0"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5">
            {related.map((p) => (
              <PieceTile key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently viewed */}
      {recentOthers.length > 0 && (
        <section className="mt-20 pt-12 border-t border-line-soft">
          <h2
            className="font-display-condensed text-fg mb-8"
            style={{ fontSize: "min(84px, 9vw)" }}
          >
            RECENTLY VIEWED
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5">
            {recentOthers.map((p) => (
              <PieceTile key={`pdp-recent-${p.id}`} product={p} compact />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-line-soft bg-bg/92 backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted truncate">
            {colorway.name} · Size {selectedSize}
          </p>
          <p className="text-sm font-semibold text-fg tabular-nums">
            {formatMoney(unitPriceUsd, unitPriceInr, currency)}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={selectedStock <= 0}
          onClick={handleAdd}
          className="h-11 px-6 shrink-0"
        >
          {selectedStock <= 0 ? "Sold out" : `Add ${selectedSize} to bag`}
        </Button>
      </div>

      {/* Photo Viewer */}
      <PhotoViewer
        images={colorway.images}
        alt={`${product.name} — ${colorway.name}`}
        initialIndex={activeImgIdx}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />

      {/* Size Chart + Recommender Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSizeGuideOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Size guide and fit recommender"
        >
          <div className="w-full max-w-[660px] max-h-[88vh] overflow-y-auto rounded-[28px] bg-panel p-6 sm:p-8 border border-line-soft shadow-hero flex flex-col gap-6">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display-title text-[32px] text-fg">SIZE &amp; FIT</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="text-sm font-medium text-muted hover:text-fg"
              >
                Close
              </button>
            </div>

            <SizeRecommender
              onApplySize={(sz) => {
                if ((colorway.stock[sz] ?? 0) > 0) {
                  setSelectedSize(sz);
                  toast.success(`Selected size ${sz}`);
                } else {
                  toast(`Size ${sz} is out of stock in ${colorway.name}`);
                }
                setSizeGuideOpen(false);
              }}
            />

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-[0.06em] text-muted">
                    <th className="py-2.5 pr-4">Size</th>
                    <th className="py-2.5 px-3">Chest</th>
                    <th className="py-2.5 px-3">Shoulder</th>
                    <th className="py-2.5 px-3">Length</th>
                    <th className="py-2.5 pl-3">Sleeve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft tabular-nums">
                  {SIZE_CHART.map((row) => (
                    <tr
                      key={row.size}
                      className={cn(selectedSize === row.size && "bg-card font-semibold")}
                    >
                      <td className="py-3 pr-4">{row.size}</td>
                      <td className="py-3 px-3">{row.chestCm} cm</td>
                      <td className="py-3 px-3">{row.shoulderCm} cm</td>
                      <td className="py-3 px-3">{row.lengthCm} cm</td>
                      <td className="py-3 pl-3">{row.sleeveCm} cm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
