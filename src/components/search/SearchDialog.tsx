"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Fuse from "fuse.js";
import { ArrowRight, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMoney } from "@/constants/store";

export function SearchDialog() {
  const { searchOpen, setSearchOpen, products, currency } = useStore();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Focus input immediately without animation (DESIGN.md rule: Don't animate search!)
  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  const fuse = useMemo(
    () =>
      new Fuse(products, {
        keys: [
          "name",
          "shortWord",
          "category",
          "fabric",
          "tagline",
          "colorways.name",
        ],
        threshold: 0.35,
      }),
    [products]
  );

  const results = useMemo(() => {
    if (!query.trim()) return products.slice(0, 6);
    return fuse.search(query.trim()).map((r) => r.item);
  }, [query, products, fuse]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] px-4 bg-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Search shirts"
    >
      <div className="w-full max-w-[680px] rounded-[28px] bg-panel border border-line-soft shadow-hero overflow-hidden">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-line-soft">
          <Search className="h-5 w-5 text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search poplin, linen, overshirt, stripe, obsidian..."
            className="flex-1 bg-transparent text-[15px] text-fg placeholder:text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-medium text-muted hover:text-fg px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="inline-flex h-9 w-9 items-center justify-center rounded-pill text-fg hover:bg-card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display-title text-[28px] text-fg">NO MATCHES</p>
              <p className="mt-1 text-sm text-muted">
                Try searching by silhouette (“overshirt”), weave (“linen”), or shade (“obsidian”).
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {results.map((product) => {
                const thumb = product.colorways[0]?.images[0];
                return (
                  <li key={product.id}>
                    <Link
                      href={`/${product.category}/${product.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-4 rounded-[18px] p-2.5 hover:bg-card transition-colors"
                    >
                      <div className="h-16 w-12 rounded-[12px] bg-photo overflow-hidden shrink-0">
                        {thumb && (
                          <img
                            src={thumb}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-medium text-fg truncate">
                          {product.name}
                        </p>
                        <p className="text-[13px] text-muted truncate capitalize">
                          {product.category} · {product.colorways.map((c) => c.name).join(", ")}
                        </p>
                      </div>
                      <span className="text-[14px] font-medium text-fg tabular-nums shrink-0">
                        {formatMoney(product.priceUsd, product.priceInr, currency)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-line-soft text-xs text-muted">
          <span>
            {query.trim()
              ? `${results.length} piece${results.length === 1 ? "" : "s"} found`
              : "Featured pieces"}
          </span>
          <Link
            href={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/new-in"}
            onClick={() => setSearchOpen(false)}
            className="inline-flex items-center gap-1 font-medium text-fg hover:underline underline-offset-4"
          >
            View full catalog <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
