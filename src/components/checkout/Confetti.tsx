"use client";

import React, { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/utils";

const PIECES = Array.from({ length: 28 }).map((_, i) => ({
  id: i,
  left: `${(i * 3.6 + 2) % 98}%`,
  delay: `${(i % 7) * 80}ms`,
  duration: `${2200 + (i % 5) * 350}ms`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (20 + (i % 6) * 14)}px`,
  spin: `${360 + (i % 4) * 180}deg`,
  size: i % 3 === 0 ? 8 : 6,
  mono: i % 2 === 0,
}));

export function Confetti() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    setActive(true);
    const t = window.setTimeout(() => setActive(false), 3800);
    return () => window.clearTimeout(t);
  }, []);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {PIECES.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-[2px]"
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size * 1.6}px`,
              backgroundColor: p.mono ? "var(--fg)" : "var(--muted)",
              animation: `confetti-fall ${p.duration} ${p.delay} cubic-bezier(0.23, 1, 0.32, 1) forwards`,
              "--drift": p.drift,
              "--spin": p.spin,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
