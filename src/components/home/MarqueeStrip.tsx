"use client";

import React from "react";

const ITEMS = [
  "TWO-PLY SEA ISLAND POPLIN",
  "22 SPI FRENCH SEAMS",
  "BELGIAN FLAX LINEN",
  "340 GSM BRUSHED TWILL",
  "COMPLIMENTARY COTTON DUST BAG",
  "SMALL-BATCH CUTTING",
  "CUSTOM CUFF MONOGRAMMING",
  "USE CODE SELAVA10 FOR 10% OFF",
];

export function MarqueeStrip() {
  const track = [...ITEMS, ...ITEMS];
  return (
    <div
      aria-label="Craftsmanship highlights"
      className="group w-full overflow-hidden border-y border-line-soft bg-bg py-3.5 select-none"
    >
      <div className="marquee-track flex w-max items-center gap-8">
        {track.map((text, idx) => (
          <React.Fragment key={`${text}-${idx}`}>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-fg/85 whitespace-nowrap">
              {text}
            </span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-muted shrink-0" />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
