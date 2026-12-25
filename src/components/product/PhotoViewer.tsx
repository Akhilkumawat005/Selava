"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

interface PhotoViewerProps {
  images: string[];
  alt: string;
  initialIndex: number;
  open: boolean;
  onClose: () => void;
}

/**
 * Full-window Photo Viewer over fixed Photo Ground (#E4E7EA) in BOTH themes.
 * Click enlarges 2x and pans smoothly with the pointer; arrows/keys step photos.
 */
export function PhotoViewer({
  images,
  alt,
  initialIndex,
  open,
  onClose,
}: PhotoViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  useEffect(() => {
    setIndex(initialIndex);
    setZoomed(false);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") {
        setZoomed(false);
        setIndex((i) => (i + 1) % images.length);
      } else if (e.key === "ArrowLeft") {
        setZoomed(false);
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, images.length]);

  if (!open || images.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#E4E7EA] text-[#111214] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Product photo viewer"
    >
      {/* Top glass bar */}
      <div className="relative z-20 flex items-center justify-between p-4 lg:p-6">
        <span className="photo-glass rounded-pill px-4 h-10 inline-flex items-center text-sm font-medium tabular-nums">
          {index + 1} / {images.length}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? "Zoom out" : "Zoom in 2x"}
            className="photo-glass inline-flex h-10 w-10 items-center justify-center rounded-pill hover:bg-white transition-colors"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="photo-glass inline-flex h-10 w-10 items-center justify-center rounded-pill hover:bg-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden px-4 cursor-zoom-in"
        style={{ cursor: zoomed ? "zoom-out" : "zoom-in" }}
        onClick={() => setZoomed((z) => !z)}
        onMouseMove={(e) => {
          if (!zoomed) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setOrigin({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
          });
        }}
      >
        <img
          src={images[index]}
          alt={`${alt} — photo ${index + 1}`}
          className="max-h-full max-w-full object-contain select-none transition-transform duration-200 ease-out"
          style={{
            transform: zoomed ? "scale(2)" : "scale(1)",
            transformOrigin: `${origin.x}% ${origin.y}%`,
          }}
          draggable={false}
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed(false);
                setIndex((i) => (i - 1 + images.length) % images.length);
              }}
              aria-label="Previous photo"
              className="hidden sm:inline-flex photo-glass absolute left-6 top-1/2 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-pill hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed(false);
                setIndex((i) => (i + 1) % images.length);
              }}
              aria-label="Next photo"
              className="hidden sm:inline-flex photo-glass absolute right-6 top-1/2 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-pill hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {images.length > 1 && (
        <div className="relative z-20 flex justify-center p-4 lg:p-6">
          <div className="photo-glass inline-flex items-center gap-2 rounded-pill p-1.5">
            {images.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => {
                  setZoomed(false);
                  setIndex(i);
                }}
                aria-label={`View photo ${i + 1}`}
                className={cn(
                  "h-14 w-11 overflow-hidden rounded-pill border-2 transition-all",
                  i === index ? "border-[#111214]" : "border-transparent opacity-65 hover:opacity-100"
                )}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
