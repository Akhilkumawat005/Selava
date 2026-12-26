"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Heart,
  LogOut,
  Package,
  Printer,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMoney, formatOrderDate } from "@/constants/store";
import { buttonClasses } from "@/components/ui/Button";
import { PieceTile } from "@/components/catalog/PieceTile";
import type { OrderStatus } from "@/types/store";
import { cn } from "@/lib/utils";

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "confirmed", label: "Confirmed" },
  { key: "tailoring_qc", label: "Atelier QC" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
];

export default function OrdersPage() {
  const router = useRouter();
  const {
    orders,
    wishlist,
    products,
    cartCount,
    principal,
    signOut,
  } = useStore();

  const savedProducts = wishlist
    .map((w) => products.find((p) => p.id === w.productId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const handleSignOut = () => {
    signOut();
    router.push("/");
  };

  return (
    <div className="px-4 lg:px-8 pt-6 pb-24 flex flex-col gap-12">
      {/* Clean Account Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-line-soft">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
            {principal ? (
              <span className="inline-flex items-center gap-2">
                {principal.name} · {principal.email}
                {principal.verified && (
                  <span className="inline-flex items-center gap-1 rounded-pill bg-card px-2 py-0.5 text-[10px] text-fg">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </span>
                )}
              </span>
            ) : (
              "My Account"
            )}
          </p>
          <h1
            className="font-display-condensed text-fg"
            style={{ fontSize: "min(170px, 15vw)" }}
          >
            {principal ? "ACCOUNT" : "ORDERS"}
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {principal?.role === "admin" && (
            <Link href="/admin" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              <Settings className="h-4 w-4" /> Studio Admin
            </Link>
          )}
          {principal ? (
            <button
              type="button"
              onClick={handleSignOut}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          ) : (
            <Link href="/login" className={buttonClasses({ variant: "primary", size: "sm" })}>
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Quick Account Overview Cards (no blank void!) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/wishlist"
          className="rounded-[24px] bg-panel border border-line-soft p-6 flex items-center justify-between hover:border-fg transition-colors"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Saved Shirts
            </p>
            <p className="font-display-condensed text-[48px] text-fg tabular-nums leading-none mt-2">
              {wishlist.length}
            </p>
          </div>
          <Heart className="h-6 w-6 text-muted" strokeWidth={1.6} />
        </Link>

        <Link
          href="/cart"
          className="rounded-[24px] bg-panel border border-line-soft p-6 flex items-center justify-between hover:border-fg transition-colors"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              In Your Bag
            </p>
            <p className="font-display-condensed text-[48px] text-fg tabular-nums leading-none mt-2">
              {cartCount}
            </p>
          </div>
          <ShoppingBag className="h-6 w-6 text-muted" strokeWidth={1.6} />
        </Link>

        <div className="rounded-[24px] bg-panel border border-line-soft p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Orders Placed
            </p>
            <p className="font-display-condensed text-[48px] text-fg tabular-nums leading-none mt-2">
              {orders.length}
            </p>
          </div>
          <Package className="h-6 w-6 text-muted" strokeWidth={1.6} />
        </div>
      </div>

      {/* Order History Section */}
      <section className="flex flex-col gap-6">
        <h2 className="font-display-title text-[32px] text-fg">ORDER HISTORY</h2>

        {orders.length === 0 ? (
          <div className="rounded-section bg-panel border border-line-soft py-16 px-6 flex flex-col items-center text-center">
            <div className="h-14 w-14 rounded-pill bg-bg flex items-center justify-center mb-4 text-muted">
              <Package className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <p className="font-display-title text-[28px] text-fg">NO ORDERS YET</p>
            <p className="mt-2 text-sm text-muted max-w-[36ch]">
              When you place an order, you can track tailoring, dispatch, and download invoices right here.
            </p>
            <Link href="/new-in" className={buttonClasses({ variant: "primary", className: "mt-6" })}>
              Explore shirts <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {orders.map((order) => {
              const currentIdx = STATUS_STEPS.findIndex((s) => s.key === order.status);
              return (
                <article
                  key={order.id}
                  className="rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display-title text-[28px] text-fg tabular-nums">
                          {order.orderNumber}
                        </h3>
                        <span className="rounded-pill bg-fg text-bg px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]">
                          {STATUS_STEPS[currentIdx]?.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        Placed {formatOrderDate(order.createdAt)} · {order.items.length}{" "}
                        {order.items.length === 1 ? "item" : "items"} · {order.shippingAddress.city}
                        {order.promoCode ? ` · Code ${order.promoCode}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2">
                      <span className="text-xl font-semibold text-fg tabular-nums">
                        {formatMoney(order.totalUsd, order.totalInr, order.currency)}
                      </span>
                      <Link
                        href={`/result?session_id=${encodeURIComponent(order.sessionId)}`}
                        className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fg"
                      >
                        <Printer className="h-3.5 w-3.5" /> View invoice
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {STATUS_STEPS.map((step, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={step.key} className="flex flex-col gap-2">
                          <div
                            className={cn(
                              "h-1.5 rounded-pill transition-colors duration-350",
                              done ? "bg-fg" : "bg-line-soft"
                            )}
                          />
                          <span
                            className={cn(
                              "text-[11px] sm:text-xs font-medium",
                              done ? "text-fg" : "text-muted"
                            )}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {order.items.map((item, idx) => (
                      <Link
                        key={`${order.id}-${idx}`}
                        href={`/${item.category}/${item.slug}`}
                        className="flex items-center gap-3 rounded-[18px] bg-bg p-2.5 hover:opacity-85 transition-opacity"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-16 w-12 rounded-[12px] bg-photo object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-fg truncate">{item.name}</p>
                          <p className="text-xs text-muted">
                            {item.colorName} · {item.size} × {item.quantity}
                            {item.monogram ? ` · ${item.monogram}` : ""}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Wardrobe Preview */}
      {savedProducts.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display-title text-[32px] text-fg">SAVED SHIRTS</h2>
            <Link href="/wishlist" className="text-sm font-medium text-fg underline underline-offset-4">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-8 sm:gap-x-5">
            {savedProducts.map((product) => (
              <PieceTile key={product.id} product={product} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
