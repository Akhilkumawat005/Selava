"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, LogOut, Package, Printer, Settings, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMoney, formatOrderDate } from "@/constants/store";
import { buttonClasses } from "@/components/ui/Button";
import type { OrderStatus } from "@/types/store";
import { cn } from "@/lib/utils";

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "confirmed", label: "Confirmed" },
  { key: "tailoring_qc", label: "Atelier QC" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
];

export default function OrdersPage() {
  const { orders, principal, signOut, advanceOrderStatus } = useStore();

  return (
    <div className="px-4 lg:px-8 pt-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-line-soft">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
            {principal ? `${principal.name} · ${principal.email}` : "Guest Session"}
          </p>
          <h1
            className="font-display-condensed text-fg"
            style={{ fontSize: "min(190px, 16vw)" }}
          >
            ORDERS
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <Link href="/admin" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            <Settings className="h-4 w-4" /> Admin Studio
          </Link>
          {principal ? (
            <button
              type="button"
              onClick={signOut}
              className={buttonClasses({ variant: "ghost", size: "sm" })}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          ) : (
            <Link href="/login" className={buttonClasses({ variant: "primary", size: "sm" })}>
              Sign in / Switch role
            </Link>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="py-24 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-pill border border-line-soft flex items-center justify-center mb-5 text-muted">
            <Package className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <p className="font-display-title text-[34px] text-fg">NO ORDERS YET</p>
          <p className="mt-2 text-sm text-muted max-w-[34ch]">
            Complete a checkout to see server-verified order snapshots and fulfillment tracking live here.
          </p>
          <Link href="/new-in" className={buttonClasses({ variant: "primary", className: "mt-6" })}>
            Shop shirts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 flex flex-col gap-6">
          {orders.map((order) => {
            const currentIdx = STATUS_STEPS.findIndex((s) => s.key === order.status);
            return (
              <article
                key={order.id}
                className="rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-line-soft">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display-title text-[28px] text-fg tabular-nums">
                        {order.orderNumber}
                      </h2>
                      <span className="rounded-pill bg-fg text-bg px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]">
                        {STATUS_STEPS[currentIdx]?.label}
                      </span>
                      {order.serverVerified && (
                        <span className="inline-flex items-center gap-1 rounded-pill border border-line-soft px-2.5 py-1 text-[10px] font-semibold text-fg">
                          <ShieldCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1">
                      Placed {formatOrderDate(order.createdAt)} · {order.items.length}{" "}
                      {order.items.length === 1 ? "line" : "lines"} · {order.shippingAddress.city}
                      {order.promoCode ? ` · Code ${order.promoCode}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-col sm:items-end gap-2">
                    <span className="text-xl font-semibold text-fg tabular-nums">
                      {formatMoney(order.totalUsd, order.totalInr, order.currency)}
                    </span>
                    <div className="no-print flex items-center gap-3 text-xs">
                      <Link
                        href={`/result?session_id=${encodeURIComponent(order.sessionId)}`}
                        className="inline-flex items-center gap-1 text-muted hover:text-fg"
                      >
                        <Printer className="h-3.5 w-3.5" /> Receipt
                      </Link>
                      {currentIdx < STATUS_STEPS.length - 1 && (
                        <button
                          type="button"
                          onClick={() => advanceOrderStatus(order.id)}
                          className="font-medium text-fg underline underline-offset-4"
                        >
                          Simulate next stage →
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Stepper */}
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

                {order.giftNote && (
                  <p className="text-xs text-muted italic">
                    Note: “{order.giftNote}”
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {order.items.map((item, idx) => (
                    <Link
                      key={`${order.id}-${idx}`}
                      href={`/${item.category}/${item.slug}`}
                      className="flex items-center gap-3 rounded-[18px] border border-line-soft p-2.5 hover:border-fg transition-colors"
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
    </div>
  );
}
