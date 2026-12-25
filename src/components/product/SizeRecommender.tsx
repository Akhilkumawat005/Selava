"use client";

import React, { useMemo, useState } from "react";
import { Ruler } from "lucide-react";
import type { SizeCode } from "@/types/store";
import { SIZE_CHART } from "@/constants/store";
import { cn } from "@/lib/utils";

type FitPref = "tailored" | "relaxed" | "boxy";

interface SizeRecommenderProps {
  onApplySize?: (size: SizeCode) => void;
}

export function SizeRecommender({ onApplySize }: SizeRecommenderProps) {
  const [heightCm, setHeightCm] = useState(176);
  const [weightKg, setWeightKg] = useState(72);
  const [fit, setFit] = useState<FitPref>("relaxed");

  const result = useMemo(() => {
    // Practical menswear/unisex block index combining stature & build
    let score = 0;
    if (heightCm < 164) score += 0;
    else if (heightCm < 171) score += 1;
    else if (heightCm < 178) score += 2;
    else if (heightCm < 185) score += 3;
    else if (heightCm < 192) score += 4;
    else score += 5;

    if (weightKg < 58) score += 0;
    else if (weightKg < 68) score += 1;
    else if (weightKg < 78) score += 2;
    else if (weightKg < 89) score += 3;
    else if (weightKg < 100) score += 4;
    else score += 5;

    let idx = Math.round(score / 2);
    if (fit === "tailored") idx = Math.max(0, idx - 1);
    if (fit === "boxy") idx = Math.min(5, idx + 1);

    const sizes: SizeCode[] = ["XS", "S", "M", "L", "XL", "XXL"];
    const recommended = sizes[Math.min(Math.max(idx, 0), 5)];
    const row = SIZE_CHART.find((r) => r.size === recommended)!;
    const confidence =
      Math.abs(score / 2 - Math.round(score / 2)) < 0.25 ? "Strong match" : "Balanced fit";

    return { size: recommended, row, confidence };
  }, [heightCm, weightKg, fit]);

  return (
    <div className="rounded-[24px] border border-line-soft bg-bg/60 p-5 flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
          <Ruler className="h-3.5 w-3.5 text-fg" /> Find your SELAVA size
        </div>
        <span className="text-[11px] font-medium text-muted">{result.confidence}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-fg">Height</span>
            <span className="tabular-nums text-muted">{heightCm} cm</span>
          </div>
          <input
            type="range"
            min={152}
            max={200}
            value={heightCm}
            onChange={(e) => setHeightCm(Number(e.target.value))}
            className="w-full accent-[var(--fg)] cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-fg">Weight</span>
            <span className="tabular-nums text-muted">{weightKg} kg</span>
          </div>
          <input
            type="range"
            min={48}
            max={118}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value))}
            className="w-full accent-[var(--fg)] cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-pill border border-line-soft p-1">
          {(["tailored", "relaxed", "boxy"] as FitPref[]).map((pref) => (
            <button
              key={pref}
              type="button"
              onClick={() => setFit(pref)}
              className={cn(
                "h-8 rounded-pill px-3.5 text-xs font-semibold capitalize transition-colors",
                fit === pref ? "bg-fg text-bg" : "text-fg hover:bg-card"
              )}
            >
              {pref}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Recommended</p>
            <p className="font-display-condensed text-[38px] text-fg leading-none">
              {result.size}
            </p>
          </div>
          {onApplySize && (
            <button
              type="button"
              onClick={() => onApplySize(result.size)}
              className="h-10 rounded-pill bg-fg px-4 text-xs font-semibold text-bg hover:bg-hover transition-colors"
            >
              Apply {result.size}
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-muted border-t border-line-soft pt-3 tabular-nums">
        Flat garment reference for <strong>{result.size}</strong>: Chest {result.row.chestCm} cm ·
        Shoulder {result.row.shoulderCm} cm · Length {result.row.lengthCm} cm · Sleeve{" "}
        {result.row.sleeveCm} cm.
      </p>
    </div>
  );
}
