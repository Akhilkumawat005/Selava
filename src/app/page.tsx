"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Layers, Scissors, Sparkles } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { HeroDeck } from "@/components/home/HeroDeck";
import { MarqueeStrip } from "@/components/home/MarqueeStrip";
import { SectionBands } from "@/components/home/SectionBands";
import { PieceTile } from "@/components/catalog/PieceTile";
import { buttonClasses } from "@/components/ui/Button";
import { EDITORIAL_IMAGES } from "@/lib/repositories/seed-catalog";

export default function HomePage() {
  const { products } = useStore();

  const heroPieces = products.filter((p) => p.isFeaturedHero).slice(0, 5);
  const deckPieces = heroPieces.length > 0 ? heroPieces : products.slice(0, 4);
  const featuredGrid = products.slice(0, 4);

  return (
    <div className="flex flex-col">
      {/* 1. Signature Hero Carousel Deck */}
      <HeroDeck pieces={deckPieces} />

      {/* 2. Architectural Craftsmanship Marquee Ribbon */}
      <MarqueeStrip />

      {/* 3. Season Drop — 4-Column Flat Grid with Live Swatches */}
      <section className="px-4 lg:px-8 pt-16 lg:pt-24 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
              Collection 01 · Small-Batch Woven
            </p>
            <h2
              className="font-display-condensed text-fg"
              style={{ fontSize: "min(120px, 11vw)" }}
            >
              NEW ARRIVALS
            </h2>
          </div>
          <Link
            href="/new-in"
            className={buttonClasses({ variant: "secondary", size: "sm", className: "w-fit" })}
          >
            View all {products.length} shirts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5 sm:gap-y-12">
          {featuredGrid.map((product) => (
            <PieceTile key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Signature Edge-to-Edge Category Ink-Pour Rows */}
      <SectionBands />

      {/* 5. Editorial Portfolio & Atelier Teaser */}
      <section className="px-4 lg:px-8 pt-20 lg:pt-28 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 overflow-hidden rounded-section bg-photo aspect-[16/10]">
            <img
              src={EDITORIAL_IMAGES.atelier}
              alt="SELAVA shirting atelier studio"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Brand Portfolio · The Fitting Room
            </p>
            <h2
              className="font-display-condensed text-fg"
              style={{ fontSize: "min(96px, 11vw)" }}
            >
              FORM FOLLOWS WEAVE
            </h2>
            <p className="text-[15px] text-muted leading-relaxed max-w-[50ch]">
              SELAVA approaches shirting like industrial design. One quiet neutral canvas,
              four carefully engineered cloth families—120/2 two-ply poplin, Belgian flax linen,
              heavyweight brushed twill, and enzyme-washed oxford—finished with single-needle
              French seams, custom cuff monogramming, and genuine horn or pearl hardware.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/portfolio" className={buttonClasses({ variant: "primary" })}>
                Read the lookbook <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/help/sizing" className={buttonClasses({ variant: "secondary" })}>
                Find your size
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Construction Pillars */}
      <section className="px-4 lg:px-8 pt-12 lg:pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 border border-line-soft rounded-section overflow-hidden divide-y md:divide-y-0 md:divide-x divide-line-soft">
          <div className="p-8 lg:p-10 flex flex-col gap-4">
            <Scissors className="h-6 w-6 text-fg" strokeWidth={1.6} />
            <h3 className="font-display-title text-[28px] text-fg">
              SINGLE-NEEDLE SEAMS
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Every interior seam is enclosed using 22-stitches-per-inch French tailoring
              for a flat drape against the skin that holds up across years of washing.
            </p>
          </div>
          <div className="p-8 lg:p-10 flex flex-col gap-4">
            <Layers className="h-6 w-6 text-fg" strokeWidth={1.6} />
            <h3 className="font-display-title text-[28px] text-fg">
              ARCHIVAL FABRICS
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Long-staple natural fibers ranging from crisp 130 GSM poplin to dense
              340 GSM brushed organic twill—zero synthetic gloss or stiff finishes.
            </p>
          </div>
          <div className="p-8 lg:p-10 flex flex-col gap-4">
            <Sparkles className="h-6 w-6 text-fg" strokeWidth={1.6} />
            <h3 className="font-display-title text-[28px] text-fg">
              SERVER-PRICED STOREFRONT
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Test cuff monogramming, promo code <strong className="text-fg">SELAVA10</strong>,
              real <code className="text-fg">/api/checkout</code> pricing, printable PDF invoices,
              and the full 3-tab Admin Operations Studio.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
