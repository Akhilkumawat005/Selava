"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { EASE_OUT_CSS } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/utils";

/**
 * Edge-to-edge signature category rows from DESIGN.md:
 * Ink pours in from the edge the pointer entered (450ms ease-out) and
 * drains through the edge it leaves by (350ms), inverting type color cleanly.
 */
export function SectionBands() {
  const { products } = useStore();

  return (
    <section
      aria-label="Shop by shirting silhouette"
      className="w-full border-t border-b border-line-soft divide-y divide-line-soft"
    >
      {CATEGORIES.map((cat) => {
        const count = products.filter((p) => p.category === cat.slug).length;
        const preview = products.find((p) => p.category === cat.slug)?.colorways[0]?.images[0];
        return (
          <BandRow
            key={cat.slug}
            href={`/${cat.slug}`}
            headline={cat.headline}
            label={cat.label}
            count={count}
            preview={preview}
          />
        );
      })}
    </section>
  );
}

function BandRow({
  href,
  headline,
  label,
  count,
  preview,
}: {
  href: string;
  headline: string;
  label: string;
  count: number;
  preview?: string;
}) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const wordRef = useRef<HTMLSpanElement | null>(null);

  const edgeFromEvent = (e: React.PointerEvent<HTMLAnchorElement>): "top" | "bottom" => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    return y < rect.height / 2 ? "top" : "bottom";
  };

  const handleEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const fill = fillRef.current;
    if (!fill) return;
    if (prefersReducedMotion()) {
      fill.style.clipPath = "inset(0% 0% 0% 0%)";
      return;
    }
    const edge = edgeFromEvent(e);
    fill.getAnimations().forEach((a) => a.cancel());
    const start = edge === "top" ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)";
    fill.animate(
      [{ clipPath: start }, { clipPath: "inset(0% 0% 0% 0%)" }],
      { duration: 450, easing: EASE_OUT_CSS, fill: "forwards" }
    );
    wordRef.current?.animate(
      [{ transform: "translateX(0px)" }, { transform: "translateX(14px)" }],
      { duration: 420, easing: EASE_OUT_CSS, fill: "forwards" }
    );
  };

  const handleLeave = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const fill = fillRef.current;
    if (!fill) return;
    if (prefersReducedMotion()) {
      fill.style.clipPath = "inset(100% 0% 0% 0%)";
      return;
    }
    const edge = edgeFromEvent(e);
    fill.getAnimations().forEach((a) => a.cancel());
    const end = edge === "top" ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)";
    fill.animate(
      [{ clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: end }],
      { duration: 350, easing: EASE_OUT_CSS, fill: "forwards" }
    );
    wordRef.current?.animate(
      [{ transform: "translateX(14px)" }, { transform: "translateX(0px)" }],
      { duration: 350, easing: EASE_OUT_CSS, fill: "forwards" }
    );
  };

  const RowContent = ({ inverted = false }: { inverted?: boolean }) => (
    <div className="flex items-center justify-between gap-4 px-4 lg:px-8 py-6 sm:py-8 lg:py-10 w-full">
      <div className="flex items-baseline gap-4 min-w-0">
        <span
          ref={!inverted ? wordRef : undefined}
          className="font-display-condensed leading-[0.82] whitespace-nowrap"
          style={{ fontSize: "min(124px, 11vw)" }}
        >
          {headline}
        </span>
        <span
          className={
            inverted
              ? "hidden md:inline-block text-sm font-medium opacity-80 tabular-nums"
              : "hidden md:inline-block text-sm font-medium text-muted tabular-nums"
          }
        >
          {count} {count === 1 ? "piece" : "pieces"} · {label}
        </span>
      </div>

      <div className="flex items-center gap-5 shrink-0">
        {preview && (
          <div className="hidden sm:block h-16 w-12 lg:h-20 lg:w-16 overflow-hidden rounded-[14px] bg-photo shrink-0">
            <img src={preview} alt="" className="h-full w-full object-cover" />
          </div>
        )}
        <ArrowUpRight className="h-8 w-8 sm:h-11 sm:w-11 lg:h-14 lg:w-14" strokeWidth={1.6} />
      </div>
    </div>
  );

  return (
    <Link
      href={href}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      aria-label={`${label} (${count} pieces)`}
      className="relative block w-full overflow-hidden text-fg focus-visible:bg-fg focus-visible:text-bg focus-visible:outline-none"
    >
      <RowContent />

      {/* Ink flood overlay clipping from top or bottom edge */}
      <div
        ref={fillRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-fg text-bg"
        style={{ clipPath: "inset(100% 0% 0% 0%)" }}
      >
        <RowContent inverted />
      </div>
    </Link>
  );
}
