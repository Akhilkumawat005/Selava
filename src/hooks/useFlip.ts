"use client";

import { useLayoutEffect, useRef } from "react";
import { EASE_DRAWER_CSS } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/utils";

/**
 * FLIP layout animation hook inspired by DESIGN.md's Re-arranging rule.
 * Any child inside the returned container ref with `[data-flip-id="<id>"]`
 * glides smoothly (500ms drawer curve, 20ms stagger) from its previous
 * bounding box to its new one when `triggerKey` changes.
 */
export function useFlip<T extends HTMLElement>(triggerKey: string | number) {
  const containerRef = useRef<T | null>(null);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const firstRenderRef = useRef(true);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const elements = Array.from(
      container.querySelectorAll<HTMLElement>("[data-flip-id]")
    );
    const nextRects = new Map<string, DOMRect>();
    elements.forEach((el) => {
      const id = el.dataset.flipId;
      if (id) nextRects.set(id, el.getBoundingClientRect());
    });

    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      prevRectsRef.current = nextRects;
      return;
    }

    if (prefersReducedMotion()) {
      prevRectsRef.current = nextRects;
      return;
    }

    const vh = window.innerHeight;
    let movedCount = 0;

    elements.forEach((el) => {
      const id = el.dataset.flipId;
      if (!id) return;
      const next = nextRects.get(id);
      if (!next) return;
      const prev = prevRectsRef.current.get(id);

      if (!prev) {
        // Newly arriving piece rises 12px and fades in
        el.animate(
          [
            { opacity: 0, transform: "translateY(12px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            duration: 400,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            fill: "both",
          }
        );
        return;
      }

      const isVisible =
        (prev.bottom >= -60 && prev.top <= vh + 60) ||
        (next.bottom >= -60 && next.top <= vh + 60);
      if (!isVisible) return;

      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

      // Cancel any running animations so rapid toggles carry on smoothly
      el.getAnimations().forEach((a) => a.cancel());

      const delay = Math.min(movedCount, 10) * 20;
      movedCount += 1;

      el.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        {
          duration: 500,
          delay,
          easing: EASE_DRAWER_CSS,
          fill: "both",
        }
      );
    });

    prevRectsRef.current = nextRects;
  }, [triggerKey]);

  return containerRef;
}
