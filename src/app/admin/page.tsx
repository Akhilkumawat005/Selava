"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ExternalLink,
  Layers,
  Package,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Server,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/context/StoreContext";
import { CATEGORIES, SIZES, formatMoney, formatOrderDate } from "@/constants/store";
import type { CategorySlug, OrderStatus, Product, SizeCode } from "@/types/store";
import { Button } from "@/components/ui/Button";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import { EASE_IN_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

type AdminTab = "catalog" | "orders" | "api";

const ARCH_MODULES = [
  {
    layer: "Storefront",
    files: "page.tsx · HeroDeck.tsx · MarqueeStrip.tsx · CatalogListing.tsx · ProductView.tsx",
    note: "Editorial shirt storefront with unobstructed poster mastheads, ink-pour category bands, live swatches, fit recommender, monogramming, and full-window photo viewer.",
  },
  {
    layer: "Identity",
    files: "/api/auth/[...all] · /login · /email-verification · /forgot-password · /reset-password",
    note: "Better Auth backed by Supabase PostgreSQL (app_private) with email verification, password reset, rate limiting, and optional Google OAuth.",
  },
  {
    layer: "Shopping",
    files: "BagDrawer.tsx · /wishlist · /cart · /api/products · /api/user/*",
    note: "Public catalog served from Postgres (with seed fallback), promo codes, cuff monogramming, and Principal-scoped cart/wishlist APIs.",
  },
  {
    layer: "Catalog Operations",
    files: "/admin · /api/admin/products · /api/admin/upload",
    note: "Create, edit, archive & restore shirts with live StorefrontPreview, size stock matrix, and service-role uploads to Supabase Storage (product-images).",
  },
  {
    layer: "Payments & Fulfillment",
    files: "/api/razorpay/* · /api/stripe/* · /api/cron/fulfillment · /result · /orders",
    note: "Server-priced Razorpay (India: UPI/Cards/NetBanking) & optional Stripe Checkout, HMAC-verified webhooks, idempotent fulfillment, daily cron sweep, and Resend emails.",
  },
];

const EMPTY_STOCK = Object.fromEntries(SIZES.map((s) => [s, 8])) as Record<SizeCode, number>;

export default function AdminPage() {
  const {
    allProductsIncludingArchived,
    orders,
    currency,
    createProduct,
    updateProduct,
    archiveProduct,
    advanceOrderStatus,
    resetCatalog,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>("catalog");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<OrderStatus | "all">("all");
  const [apiProbe, setApiProbe] = useState<{
    mode?: string;
    capabilities?: Record<string, boolean | string>;
    productsCount?: number;
    raw?: string;
  } | null>(null);
  const [probing, setProbing] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Shared Create / Edit form state
  const [name, setName] = useState("");
  const [shortWord, setShortWord] = useState("");
  const [category, setCategory] = useState<CategorySlug>("poplin");
  const [priceUsd, setPriceUsd] = useState("128");
  const [colorName, setColorName] = useState("Obsidian");
  const [colorHex, setColorHex] = useState("#1E1F22");
  const [fabric, setFabric] = useState("Two-ply organic cotton poplin");
  const [gsm, setGsm] = useState("140");
  const [tagline, setTagline] = useState(
    "Architectural silhouette drafted in small batches with enclosed French seams."
  );
  const [stockMatrix, setStockMatrix] = useState<Record<SizeCode, number>>({ ...EMPTY_STOCK });

  const liveCount = allProductsIncludingArchived.filter((p) => !p.archived).length;
  const archivedCount = allProductsIncludingArchived.length - liveCount;
  const lowStockCount = allProductsIncludingArchived.filter(
    (p) =>
      !p.archived &&
      p.colorways.some((cw) => Object.values(cw.stock).some((qty) => qty <= 2))
  ).length;
  const revenueUsd = orders.reduce((acc, o) => acc + o.totalUsd, 0);
  const revenueInr = orders.reduce((acc, o) => acc + o.totalInr, 0);

  const filteredOrders = useMemo(
    () =>
      orderFilter === "all"
        ? orders
        : orders.filter((o) => o.status === orderFilter),
    [orders, orderFilter]
  );

  const previewImage = useMemo(() => {
    if (uploadedImageUrl) return uploadedImageUrl;
    if (editingId) {
      const target = allProductsIncludingArchived.find((p) => p.id === editingId);
      if (target?.colorways[0]?.images[0]) return target.colorways[0].images[0];
    }
    return (
      SEED_PRODUCTS.find((p) => p.category === category)?.colorways[0]?.images[0] ??
      SEED_PRODUCTS[0].colorways[0].images[0]
    );
  }, [uploadedImageUrl, editingId, category, allProductsIncludingArchived]);

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", category);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.publicUrl) {
        setUploadedImageUrl(data.publicUrl);
        toast.success("Uploaded photo to Supabase Storage (product-images)");
      } else {
        toast.error(
          data?.message ??
            data?.error ??
            "Upload unavailable until Supabase Storage keys are added."
        );
      }
    } catch {
      toast.error("Upload failed. Check Supabase configuration.");
    } finally {
      setUploading(false);
    }
  };

  const startCreate = () => {
    setEditingId(null);
    setName("");
    setShortWord("");
    setCategory("poplin");
    setPriceUsd("128");
    setColorName("Obsidian");
    setColorHex("#1E1F22");
    setFabric("Two-ply organic cotton poplin");
    setGsm("140");
    setTagline("Architectural silhouette drafted in small batches with enclosed French seams.");
    setStockMatrix({ ...EMPTY_STOCK });
    setFormOpen(true);
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setShortWord(product.shortWord);
    setCategory(product.category);
    setPriceUsd(String(product.priceUsd));
    setColorName(product.colorways[0]?.name ?? "Primary");
    setColorHex(product.colorways[0]?.hex ?? "#1E1F22");
    setFabric(product.fabric);
    setGsm(String(product.gsm));
    setTagline(product.tagline);
    setStockMatrix({ ...(product.colorways[0]?.stock ?? EMPTY_STOCK) });
    setFormOpen(true);
    window.scrollTo({ top: 180, behavior: "smooth" });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error("Please enter a shirt name.");
      return;
    }
    const usd = Math.max(10, Number(priceUsd) || 120);
    const inr = Math.round(usd * 84);

    if (editingId) {
      const existing = allProductsIncludingArchived.find((p) => p.id === editingId);
      if (!existing) return;
      const updatedColorways = existing.colorways.map((cw, idx) =>
        idx === 0
          ? { ...cw, name: colorName.trim() || cw.name, hex: colorHex, stock: { ...stockMatrix } }
          : cw
      );
      updateProduct(editingId, {
        name: cleanName,
        shortWord: (shortWord.trim() || cleanName.split(" ")[0]).toUpperCase(),
        category,
        priceUsd: usd,
        priceInr: inr,
        fabric: fabric.trim() || existing.fabric,
        gsm: Math.max(80, Number(gsm) || existing.gsm),
        tagline: tagline.trim() || existing.tagline,
        colorways: updatedColorways,
      });
      toast.success(`Saved changes to “${cleanName}”`);
    } else {
      const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      createProduct({
        slug: `${slug}-${Date.now().toString(36).slice(-3)}`,
        name: cleanName,
        shortWord: (shortWord.trim() || cleanName.split(" ")[0]).toUpperCase(),
        category,
        priceUsd: usd,
        priceInr: inr,
        tagline: tagline.trim() || "Small-batch SELAVA shirting.",
        description:
          "Drafted inside the SELAVA Admin Catalog Studio. Published immediately to the storefront with durable catalog identity.",
        fabric: fabric.trim() || "Organic cotton weave",
        gsm: Math.max(80, Number(gsm) || 150),
        origin: "Studio Batch",
        fit: "Relaxed straight cut",
        details: ["Single-needle French seams", "Genuine mother-of-pearl buttons", "Curved hem"],
        care: ["Cold gentle wash (30°C)", "Line dry in shade"],
        isNew: true,
        isFeaturedHero: false,
        archived: false,
        colorways: [
          {
            name: colorName.trim() || "Charcoal",
            hex: colorHex,
            sku: `SLV-${category.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
            images: [previewImage],
            stock: { ...stockMatrix },
          },
        ],
      });
      toast.success(`Published “${cleanName}” live to /${category}`);
    }

    setFormOpen(false);
    setEditingId(null);
    setUploadedImageUrl(null);
  };

  const runApiProbe = async () => {
    setProbing(true);
    try {
      const [h, p] = await Promise.all([
        fetch("/api/health").then((r) => r.json()),
        fetch("/api/products").then((r) => r.json()),
      ]);
      setApiProbe({
        mode: h.mode,
        capabilities: h.capabilities,
        productsCount: p.count,
        raw: JSON.stringify({ health: h, productsCount: p.count, catalogSource: p.source }, null, 2),
      });
      toast.success("Checked live backend readiness");
    } catch (err) {
      setApiProbe({ raw: `Error: ${String(err)}` });
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="px-4 lg:px-8 pt-6 pb-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-line-soft">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
            Catalog Operations · Admin Console
          </p>
          <h1
            className="font-display-condensed text-fg"
            style={{ fontSize: "min(170px, 15vw)" }}
          >
            ADMIN STUDIO
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {tab === "catalog" && (
            <Button
              type="button"
              variant="primary"
              onClick={() => (formOpen && !editingId ? setFormOpen(false) : startCreate())}
            >
              <Plus className="h-4 w-4" />
              {formOpen && !editingId ? "Hide form" : "Add new shirt"}
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              resetCatalog();
              setFormOpen(false);
              setEditingId(null);
              toast.success("Catalog reset to default 8 signature shirts.");
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset seed
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-line-soft divide-y lg:divide-y-0 lg:divide-x divide-line-soft py-8">
        <div className="px-4 py-3 lg:py-0 first:pl-0">
          <p className="text-xs uppercase tracking-[0.06em] text-muted">Live / Archived</p>
          <p className="font-display-condensed text-[52px] text-fg tabular-nums mt-1">
            {liveCount} <span className="text-muted text-[34px]">/ {archivedCount}</span>
          </p>
        </div>
        <div className="px-4 py-3 lg:py-0">
          <p className="text-xs uppercase tracking-[0.06em] text-muted">Low-Stock SKUs</p>
          <p className="font-display-condensed text-[52px] text-fg tabular-nums mt-1">
            {lowStockCount}
          </p>
        </div>
        <div className="px-4 py-3 lg:py-0">
          <p className="text-xs uppercase tracking-[0.06em] text-muted">Orders</p>
          <p className="font-display-condensed text-[52px] text-fg tabular-nums mt-1">
            {orders.length}
          </p>
        </div>
        <div className="px-4 py-3 lg:py-0">
          <p className="text-xs uppercase tracking-[0.06em] text-muted">Gross Revenue</p>
          <p className="font-display-condensed text-[52px] text-fg tabular-nums mt-1">
            {formatMoney(revenueUsd, revenueInr, currency)}
          </p>
        </div>
      </div>

      {/* Sliding Tab Switcher */}
      <div className="mt-8 inline-flex rounded-pill border border-line-soft p-1 overflow-x-auto max-w-full">
        {(
          [
            { id: "catalog", label: "Catalog Manager" },
            { id: "orders", label: `Orders (${orders.length})` },
            { id: "api", label: "API & Architecture" },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "relative h-10 rounded-pill px-5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap",
                active ? "text-bg" : "text-fg hover:bg-card"
              )}
            >
              {active && (
                <motion.span
                  layoutId="admin-tab-capsule"
                  transition={{ duration: 0.24, ease: EASE_IN_OUT }}
                  className="absolute inset-0 rounded-pill bg-fg"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CATALOG MANAGER */}
      {tab === "catalog" && (
        <div className="mt-8 flex flex-col gap-10">
          {formOpen && (
            <form
              onSubmit={handleSave}
              className="rounded-section border border-line-soft bg-panel p-6 sm:p-8 grid grid-cols-1 xl:grid-cols-12 gap-8"
            >
              <div className="xl:col-span-8 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display-title text-[30px] text-fg">
                    {editingId ? "EDIT SHIRT" : "PUBLISH NEW SHIRT"}
                  </h2>
                  <span className="text-xs text-muted">Syncs immediately to Storefront &amp; Search</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className="text-xs font-medium text-fg">Shirt name</span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Vesper Mandarin Shirt"
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Display word</span>
                    <input
                      type="text"
                      value={shortWord}
                      onChange={(e) => setShortWord(e.target.value)}
                      placeholder="VESPER"
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none uppercase"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Category</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CategorySlug)}
                      className="h-12 w-full rounded-field bg-field px-4 py-0 text-sm border border-line-soft focus:border-fg focus:outline-none cursor-pointer"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Price (USD)</span>
                    <input
                      type="number"
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(e.target.value)}
                      min={10}
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Weight (GSM)</span>
                    <input
                      type="number"
                      value={gsm}
                      onChange={(e) => setGsm(e.target.value)}
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Primary colorway</span>
                    <input
                      type="text"
                      value={colorName}
                      onChange={(e) => setColorName(e.target.value)}
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-fg">Swatch hex</span>
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-12 w-full rounded-field bg-field p-1.5 border border-line-soft cursor-pointer"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className="text-xs font-medium text-fg">Fabric</span>
                    <input
                      type="text"
                      value={fabric}
                      onChange={(e) => setFabric(e.target.value)}
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className="text-xs font-medium text-fg">Tagline</span>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="h-12 rounded-field bg-field px-4 text-sm border border-line-soft focus:border-fg focus:outline-none"
                    />
                  </label>
                </div>

                {/* Stock matrix */}
                <div className="border-t border-line-soft pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted mb-3">
                    Primary Colorway Stock Matrix
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {SIZES.map((sz) => (
                      <label key={sz} className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-muted text-center">{sz}</span>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={stockMatrix[sz]}
                          onChange={(e) =>
                            setStockMatrix((prev) => ({
                              ...prev,
                              [sz]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="h-10 rounded-field bg-field text-center text-sm border border-line-soft focus:border-fg focus:outline-none tabular-nums"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setFormOpen(false);
                      setEditingId(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    {editingId ? "Save changes" : "Publish to Storefront"}
                  </Button>
                </div>
              </div>

              {/* Live Storefront Preview (matches reference architecture!) */}
              <div className="xl:col-span-4 xl:border-l xl:border-line-soft xl:pl-8 flex flex-col gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                  Live Storefront Preview
                </p>
                <div className="max-w-[280px]">
                  <div className="relative aspect-[3/4] rounded-photo bg-photo overflow-hidden">
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="h-full w-full object-cover"
                    />
                    <span className="photo-glass absolute left-3 top-3 rounded-pill px-3 py-1 text-[11px] font-semibold uppercase">
                      {editingId ? "Edit" : "New"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2 mt-3 px-0.5">
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-fg truncate">
                        {name.trim() || "Untitled Shirt"}
                      </p>
                      <p className="text-xs text-muted capitalize">
                        {category} · {colorName || "Colorway"} · {gsm || "140"} GSM
                      </p>
                      <span
                        className="mt-1.5 inline-block h-3.5 w-3.5 rounded-full border border-line"
                        style={{ backgroundColor: colorHex }}
                      />
                    </div>
                    <span className="text-[15px] font-medium text-fg tabular-nums">
                      {formatMoney(
                        Math.max(10, Number(priceUsd) || 120),
                        Math.round(Math.max(10, Number(priceUsd) || 120) * 84),
                        currency
                      )}
                    </span>
                  </div>

                  <label className="mt-4 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-pill border border-line text-xs font-semibold text-fg hover:border-fg transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading…" : "Upload photo (Supabase Storage)"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </form>
          )}

          {/* Catalog Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-[0.06em] text-muted">
                  <th className="py-3 pr-4">Piece</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">GSM</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Stock</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {allProductsIncludingArchived.map((p) => {
                  const totalStock = p.colorways.reduce(
                    (acc, cw) => acc + Object.values(cw.stock).reduce((a, b) => a + b, 0),
                    0
                  );
                  const hasLow = p.colorways.some((cw) =>
                    Object.values(cw.stock).some((qty) => qty <= 2)
                  );
                  return (
                    <tr key={p.id} className={cn(p.archived && "opacity-55")}>
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.colorways[0]?.images[0]}
                            alt={p.name}
                            className="h-14 w-11 rounded-[10px] bg-photo object-cover shrink-0"
                          />
                          <div>
                            <p className="font-medium text-fg">{p.name}</p>
                            <p className="text-xs text-muted">
                              {p.colorways.map((c) => c.name).join(" · ")}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3 capitalize text-muted">{p.category}</td>
                      <td className="py-4 px-3 tabular-nums text-muted">{p.gsm}</td>
                      <td className="py-4 px-3 tabular-nums font-medium text-fg">
                        {formatMoney(p.priceUsd, p.priceInr, currency)}
                      </td>
                      <td className="py-4 px-3 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          {totalStock} pcs
                          {hasLow && !p.archived && (
                            <AlertTriangle
                              className="h-3.5 w-3.5 text-err-fg"
                              aria-label="Low stock in one or more sizes"
                            />
                          )}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-semibold",
                            p.archived
                              ? "border border-dashed border-line text-muted"
                              : "bg-card text-fg"
                          )}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {p.archived ? "Archived" : "Live"}
                        </span>
                      </td>
                      <td className="py-4 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            aria-label={`Edit ${p.name}`}
                            className="h-9 w-9 inline-flex items-center justify-center rounded-pill border border-line-soft hover:border-fg text-fg"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {!p.archived && (
                            <Link
                              href={`/${p.category}/${p.slug}`}
                              aria-label={`View ${p.name}`}
                              className="h-9 w-9 inline-flex items-center justify-center rounded-pill border border-line-soft hover:border-fg text-fg"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              archiveProduct(p.id, !p.archived);
                              toast(p.archived ? `Restored ${p.name}` : `Archived ${p.name}`);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-line-soft px-3.5 text-xs font-medium text-fg hover:border-fg"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            {p.archived ? "Restore" : "Archive"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS & FULFILLMENT */}
      {tab === "orders" && (
        <div className="mt-8 flex flex-col gap-6">
          <div className="flex flex-wrap gap-2">
            {(["all", "confirmed", "tailoring_qc", "dispatched", "delivered"] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={cn(
                    "h-9 rounded-pill px-4 text-xs font-semibold capitalize transition-colors",
                    orderFilter === st
                      ? "bg-fg text-bg"
                      : "border border-line-soft text-fg hover:border-fg"
                  )}
                >
                  {st.replace("_", " ")}
                </button>
              )
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-section border border-line-soft p-16 text-center">
              <Package className="h-8 w-8 mx-auto text-muted mb-3" strokeWidth={1.5} />
              <p className="font-display-title text-[28px] text-fg">NO MATCHING ORDERS</p>
              <p className="text-sm text-muted mt-1">
                Place a test order from your Bag to manage fulfillment here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-section border border-line-soft bg-panel p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display-title text-[24px] text-fg tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span className="rounded-pill bg-card px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-fg">
                        {order.status.replace("_", " ")}
                      </span>
                      {order.promoCode && (
                        <span className="rounded-pill border border-line-soft px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                          {order.promoCode}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      {order.shippingAddress.fullName} · {order.shippingAddress.email} ·{" "}
                      {order.shippingAddress.city} · {formatOrderDate(order.createdAt)}
                    </p>
                    <p className="text-xs text-fg/80 mt-1">
                      {order.items
                        .map(
                          (it) =>
                            `${it.quantity}× ${it.name} (${it.size}${
                              it.monogram ? `, ${it.monogram}` : ""
                            })`
                        )
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-lg font-semibold text-fg tabular-nums">
                      {formatMoney(order.totalUsd, order.totalInr, order.currency)}
                    </span>
                    <Link
                      href={`/result?session_id=${encodeURIComponent(order.sessionId)}`}
                      className="h-9 inline-flex items-center gap-1.5 rounded-pill border border-line-soft px-3.5 text-xs font-medium text-fg hover:border-fg"
                    >
                      <Printer className="h-3.5 w-3.5" /> Invoice
                    </Link>
                    {order.status !== "delivered" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          advanceOrderStatus(order.id);
                          toast.success(`Advanced ${order.orderNumber}`);
                        }}
                      >
                        Advance stage
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: API & ARCHITECTURE */}
      {tab === "api" && (
        <div className="mt-8 flex flex-col gap-8">
          <div className="rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-1">
                  <Server className="h-4 w-4" /> Live Next.js Route Handlers
                </div>
                <h2 className="font-display-title text-[30px] text-fg">
                  ENDPOINT HEALTH &amp; CONTRACT CHECK
                </h2>
              </div>
              <Button type="button" busy={probing} onClick={runApiProbe}>
                Check backend readiness
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                { key: "database", label: "Supabase PostgreSQL", sub: "app_private Drizzle schema" },
                { key: "auth", label: "Better Auth", sub: "/api/auth/[...all] email verification" },
                { key: "storage", label: "Supabase Storage", sub: "product-images public bucket" },
                { key: "razorpayWebhooks", label: "Razorpay (India · UPI/Card)", sub: "/api/razorpay/order + verify + webhooks" },
                { key: "resendEmail", label: "Resend Email", sub: "Idempotent order confirmations" },
                { key: "stripeWebhooks", label: "Stripe (Optional · Global)", sub: "/api/stripe/checkout + webhooks" },
              ].map((svc) => {
                const live = apiProbe?.capabilities?.[svc.key] === true;
                return (
                  <div
                    key={svc.key}
                    className="rounded-field border border-line-soft bg-bg p-4 flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-fg">{svc.label}</p>
                      <p className="text-muted mt-0.5">{svc.sub}</p>
                    </div>
                    {apiProbe && (
                      <span
                        className={cn(
                          "rounded-pill px-2 py-0.5 text-[10px] font-bold uppercase shrink-0",
                          live
                            ? "bg-fg text-bg"
                            : "border border-dashed border-line text-muted"
                        )}
                      >
                        {live ? "Live" : "Env Needed"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {apiProbe?.raw && (
              <pre className="rounded-field bg-bg border border-line-soft p-4 text-xs text-fg overflow-x-auto font-mono">
                {apiProbe.raw}
              </pre>
            )}
          </div>

          <section className="rounded-section border border-line-soft bg-panel p-6 sm:p-10">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
              <Layers className="h-4 w-4" /> Reference Architecture Map
            </div>
            <h2 className="font-display-title text-[34px] text-fg mb-6">
              FROM PORTFOLIO DEMO TO PRODUCTION
            </h2>
            <div className="divide-y divide-line-soft border-t border-b border-line-soft">
              {ARCH_MODULES.map((mod) => (
                <div
                  key={mod.layer}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 py-4 items-baseline"
                >
                  <span className="md:col-span-3 font-semibold text-fg text-sm">
                    {mod.layer}
                  </span>
                  <span className="md:col-span-4 font-mono text-xs text-muted">
                    {mod.files}
                  </span>
                  <span className="md:col-span-5 text-xs text-muted leading-relaxed">
                    {mod.note}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
