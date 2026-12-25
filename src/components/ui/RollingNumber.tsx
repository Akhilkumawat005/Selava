"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface RollingNumberProps {
  value: number;
  display?: string;
  className?: string;
}

/**
 * Rolls smoothly upward when a figure grows, downward when it shrinks (220ms).
 * Plays once per real change; initial render is static.
 */
export function RollingNumber({ value, display, className }: RollingNumberProps) {
  const prevRef = useRef(value);
  const [rollState, setRollState] = useState<{ key: number; dir: "up" | "down" }>({
    key: 0,
    dir: "up",
  });

  useEffect(() => {
    if (prevRef.current !== value) {
      const dir = value > prevRef.current ? "up" : "down";
      prevRef.current = value;
      setRollState((s) => ({ key: s.key + 1, dir }));
    }
  }, [value]);

  const text = display ?? String(value);

  return (
    <span className={cn("inline-flex overflow-hidden tabular-nums align-baseline", className)}>
      <span
        key={rollState.key}
        className={rollState.key > 0 ? "inline-block animate-roll" : "inline-block"}
        style={
          {
            "--roll": rollState.dir === "up" ? "10px" : "-10px",
          } as React.CSSProperties
        }
      >
        {text}
      </span>
    </span>
  );
}
