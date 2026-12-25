"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  Ruler,
  ShieldCheck,
  X,
} from "lucide-react";
import { BRAND, formatMoney } from "@/constants/store";
import { EDITORIAL_IMAGES } from "@/lib/repositories/seed-catalog";
import { useStore } from "@/context/StoreContext";
import { buttonClasses } from "@/components/ui/Button";

const FABRIC_LIBRARY = [
  {
    code: "TX-01",
    name: "Two-Ply Sea Island Poplin",
    gsm: "130 / 140 GSM",
    origin: "Fine Yarn-Dyed Weave",
    feel: "Crisp, luminous, paper-smooth hand with architectural collar hold.",
    href: "/poplin",
  },
  {
    code: "TX-02",
    name: "Stone-Washed Belgian Flax",
    gsm: "185 / 195 GSM",
    origin: "Flanders / Enzyme Washed",
    feel: "Dry, breathable open weave that softens rapidly with natural drape.",
    href: "/linen",
  },
  {
    code: "TX-03",
    name: "Brushed Organic Twill",
    gsm: "310 / 340 GSM",
    origin: "Heavyweight Workwear Loom",
    feel: "Dense diagonal twill face built to layer like a structured jacket.",
    href: "/overshirts",
  },
  {
    code: "TX-04",
    name: "Yarn-Dyed Heavy Oxford",
    gsm: "210 / 225 GSM",
    origin: "Basketweave Cotton",
    feel: "Substantial everyday staple with crisp bengal stripes and tonal dye.",
    href: "/oxford",
  },
];

const PROCESS_STEPS = [
  {
    num: "01",
    title: "Pattern Engineering",
    icon: Ruler,
    desc: "Every collar stand, armhole pitch, and back yoke pleat is drafted in-house across six graded blocks before cutting the first muslin.",
  },
  {
    num: "02",
    title: "Natural Fiber Milling",
    icon: Layers,
    desc: "Small-batch yarn-dyed cottons, washed flax linen, and organic twills sourced strictly for longevity and honest matte texture.",
  },
  {
    num: "03",
    title: "French-Seam Assembly",
    icon: Compass,
    desc: "Enclosed single-needle stitching at 22 stitches per inch, paired with real mother-of-pearl or matte corozo horn hardware.",
  },
  {
    num: "04",
    title: "Pressed & Numbered QC",
    icon: ShieldCheck,
    desc: "Individually steamed, inspected under daylight lamps, and wrapped in reusable unbleached cotton archival dust bags.",
  },
];

export default function PortfolioPage() {
  const { products, currency } = useStore();
  const galleryShots = products.slice(0, 6);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      else if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % galleryShots.length));
      else if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + galleryShots.length) % galleryShots.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, galleryShots.length]);

  const activePlate = lightboxIdx !== null ? galleryShots[lightboxIdx] : null;

  return (
    <div className="px-4 lg:px-8 pt-6 pb-20">
      <section className="pb-12 border-b border-line-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-3">
          Brand Portfolio &amp; Lookbook · Issue 01
        </p>
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(200px, 16vw)" }}
        >
          {BRAND.name} ATELIER
        </h1>
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <p className="lg:col-span-7 text-lg sm:text-xl text-fg leading-relaxed max-w-[52ch]">
            An independent shirting label built around quiet neutrality. We treat the
            everyday shirt as an architectural garment—refined proportions, honest natural
            cloth, and zero seasonal clutter.
          </p>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <Link href="/new-in" className={buttonClasses({ variant: "primary" })}>
              Shop Collection 01 <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/help/contact" className={buttonClasses({ variant: "secondary" })}>
              Commission / Inquiry
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Feature Spread */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 py-14 border-b border-line-soft">
        <div className="lg:col-span-8 overflow-hidden rounded-section bg-photo aspect-[16/10]">
          <img
            src={EDITORIAL_IMAGES.atelier}
            alt="SELAVA design atelier workspace"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="lg:col-span-4 overflow-hidden rounded-section bg-photo aspect-[4/5] lg:aspect-auto">
          <img
            src={EDITORIAL_IMAGES.fabric}
            alt="Natural woven shirt fabric detail"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Key Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line-soft border-b border-line-soft py-10">
        {[
          { figure: "04", label: "Core Shirting Silhouettes" },
          { figure: "22 SPI", label: "Single-Needle French Seams" },
          { figure: "130–340", label: "Fabric Weight Range (GSM)" },
          { figure: "100%", label: "Natural Fiber Cloth" },
        ].map((stat) => (
          <div key={stat.label} className="px-4 py-4 lg:py-0 first:pl-0">
            <p className="font-display-condensed text-[56px] sm:text-[68px] text-fg tabular-nums leading-[0.88]">
              {stat.figure}
            </p>
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      {/* Process Timeline */}
      <section className="py-16 border-b border-line-soft">
        <h2
          className="font-display-condensed text-fg mb-10"
          style={{ fontSize: "min(104px, 11vw)" }}
        >
          HOW WE BUILD
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROCESS_STEPS.map(({ num, title, icon: Icon, desc }) => (
            <div
              key={num}
              className="rounded-section border border-line-soft p-7 flex flex-col justify-between gap-8"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tabular-nums text-muted">{num}</span>
                <Icon className="h-5 w-5 text-fg" strokeWidth={1.6} />
              </div>
              <div>
                <h3 className="font-display-title text-[26px] text-fg mb-2">{title}</h3>
                <p className="text-sm text-muted leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Pattern drafting studio photograph */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-section border border-line-soft p-6 sm:p-8 bg-panel">
          <div className="lg:col-span-6 overflow-hidden rounded-[22px] bg-photo aspect-[16/10]">
            <img
              src={EDITORIAL_IMAGES.studioTeam}
              alt="Designers reviewing shirt pattern blocks in the atelier"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Pattern Room · Studio 04
            </span>
            <h3 className="font-display-title text-[34px] text-fg">
              DRAFTED BEFORE A SINGLE BOLT IS CUT
            </h3>
            <p className="text-sm text-muted leading-relaxed max-w-[48ch]">
              Each release begins with paper grading trials and wear tests across six
              body frames to refine sleeve pitch, collar roll, and straight-hem drape.
            </p>
          </div>
        </div>
      </section>

      {/* Fabric Archive */}
      <section className="py-16 border-b border-line-soft">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2
            className="font-display-condensed text-fg"
            style={{ fontSize: "min(104px, 11vw)" }}
          >
            FABRIC ARCHIVE
          </h2>
          <p className="text-sm text-muted max-w-[36ch]">
            Every garment begins with hand-feel, breathability, and drape over repeated washes.
          </p>
        </div>

        <div className="divide-y divide-line-soft border-t border-b border-line-soft">
          {FABRIC_LIBRARY.map((fab) => (
            <Link
              key={fab.code}
              href={fab.href}
              className="group grid grid-cols-1 md:grid-cols-12 gap-4 py-6 items-center hover:bg-card px-3 -mx-3 rounded-chip transition-colors"
            >
              <span className="md:col-span-1 text-xs font-semibold text-muted tabular-nums">
                {fab.code}
              </span>
              <span className="md:col-span-3 font-display-title text-[26px] text-fg">
                {fab.name}
              </span>
              <span className="md:col-span-2 text-sm font-medium text-fg tabular-nums">
                {fab.gsm}
              </span>
              <span className="md:col-span-4 text-sm text-muted">{fab.feel}</span>
              <span className="md:col-span-2 flex items-center md:justify-end gap-1.5 text-sm font-medium text-fg">
                Explore{" "}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive Lookbook Contact Sheet (Click to inspect plate!) */}
      <section className="py-16">
        <div className="flex items-end justify-between mb-8 gap-4">
          <div>
            <h2
              className="font-display-condensed text-fg"
              style={{ fontSize: "min(104px, 11vw)" }}
            >
              LOOKBOOK 01
            </h2>
            <p className="mt-2 text-xs text-muted">
              Click any plate to inspect cloth specifications &amp; jump directly to the garment.
            </p>
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted shrink-0">
            Plate 01 — 06
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {galleryShots.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group flex flex-col gap-2.5 text-left focus-visible:outline-none"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-photo bg-photo">
                <img
                  src={item.colorways[0]?.images[0]}
                  alt={`${item.name} lookbook plate`}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <span className="photo-glass absolute left-3 top-3 rounded-pill px-3 py-1 text-[11px] font-semibold tabular-nums">
                  Plate {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="photo-glass absolute bottom-3 right-3 rounded-pill px-3 py-1.5 text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Inspect plate
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 text-sm px-0.5">
                <span className="font-medium text-fg truncate">{item.name}</span>
                <span className="text-xs text-muted capitalize shrink-0">{item.category}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Architecture CTA */}
      <section className="rounded-section border border-line-soft p-8 lg:p-12 bg-panel flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-[58ch]">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
            Storefront Engineering
          </p>
          <h2 className="font-display-title text-[36px] sm:text-[44px] text-fg">
            BUILT FOR SCALE, READY TO DEPLOY
          </h2>
          <p className="mt-3 text-sm text-muted leading-relaxed">
            Includes real Next.js API route handlers (<code className="text-fg">/api/products</code>,{" "}
            <code className="text-fg">/api/checkout</code>, <code className="text-fg">/api/health</code>),
            SEO <code className="text-fg">robots.txt</code> + <code className="text-fg">sitemap.xml</code>,
            server-priced checkout snapshots, and a full 3-tab Admin Operations Console.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link href="/admin" className={buttonClasses({ variant: "primary" })}>
            Open Admin Studio <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link href="/new-in" className={buttonClasses({ variant: "secondary" })}>
            Browse Catalog
          </Link>
        </div>
      </section>

      {/* Editorial Lookbook Plate Lightbox */}
      {activePlate && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-8 bg-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Lookbook plate ${lightboxIdx + 1}: ${activePlate.name}`}
        >
          <div className="relative w-full max-w-[980px] max-h-[90vh] overflow-y-auto rounded-[28px] bg-panel border border-line-soft shadow-hero grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close lightbox"
              className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-pill bg-bg/90 text-fg border border-line-soft hover:border-fg"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="md:col-span-7 relative bg-photo aspect-[3/4] md:aspect-auto md:min-h-[540px]">
              <img
                src={activePlate.colorways[0]?.images[0]}
                alt={activePlate.name}
                className="h-full w-full object-cover"
              />
              <span className="photo-glass absolute left-4 top-4 rounded-pill px-3.5 py-1 text-xs font-semibold tabular-nums">
                Plate {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
                {String(galleryShots.length).padStart(2, "0")}
              </span>
            </div>

            <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  {activePlate.category} · {activePlate.gsm} GSM
                </p>
                <h3 className="font-display-condensed text-[52px] text-fg leading-[0.86]">
                  {activePlate.shortWord}
                </h3>
                <p className="text-base font-medium text-fg">{activePlate.name}</p>
                <p className="text-sm text-muted leading-relaxed">
                  {activePlate.description}
                </p>

                <div className="border-t border-line-soft pt-4 mt-2 flex flex-col gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">Cloth</span>
                    <span className="text-fg font-medium text-right">{activePlate.fabric}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Origin</span>
                    <span className="text-fg font-medium">{activePlate.origin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Fit Block</span>
                    <span className="text-fg font-medium">{activePlate.fit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Price</span>
                    <span className="text-fg font-semibold tabular-nums">
                      {formatMoney(activePlate.priceUsd, activePlate.priceInr, currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <Link
                  href={`/${activePlate.category}/${activePlate.slug}`}
                  className={buttonClasses({ variant: "primary", className: "w-full" })}
                >
                  Shop this piece <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + galleryShots.length) % galleryShots.length
                      )
                    }
                    className="flex-1 h-10 inline-flex items-center justify-center gap-1 rounded-pill border border-line-soft text-xs font-medium text-fg hover:border-fg"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx + 1) % galleryShots.length)
                    }
                    className="flex-1 h-10 inline-flex items-center justify-center gap-1 rounded-pill border border-line-soft text-xs font-medium text-fg hover:border-fg"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
