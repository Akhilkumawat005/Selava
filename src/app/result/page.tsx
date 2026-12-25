"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ArrowRight, Loader2, Printer, ShieldCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { formatMoney, formatOrderDate } from "@/constants/store";
import { Confetti } from "@/components/checkout/Confetti";
import { Button, buttonClasses } from "@/components/ui/Button";
import type { CurrencyCode, Order } from "@/types/store";

interface ServerOrderRow {
  id: string;
  orderNumber: string;
  principalId: string | null;
  stripeSessionId: string;
  status: Order["status"];
  currency: CurrencyCode;
  promoCode?: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  items: Order["items"];
  shippingAddress: Order["shippingAddress"];
  giftNote?: string | null;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
}

function mapServerOrder(row: ServerOrderRow): Order {
  const isInr = row.currency === "INR";
  const conv = (cents: number) => Math.round(cents / 100);
  const sub = conv(row.subtotalCents);
  const disc = conv(row.discountCents);
  const ship = conv(row.shippingCents);
  const tot = conv(row.totalCents);

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    principalId: row.principalId,
    sessionId: row.stripeSessionId,
    status: row.status,
    currency: row.currency,
    promoCode: row.promoCode ?? undefined,
    subtotalUsd: isInr ? Math.round(sub / 84) : sub,
    subtotalInr: isInr ? sub : sub * 84,
    discountUsd: isInr ? Math.round(disc / 84) : disc,
    discountInr: isInr ? disc : disc * 84,
    shippingUsd: isInr ? Math.round(ship / 84) : ship,
    shippingInr: isInr ? ship : ship * 84,
    totalUsd: isInr ? Math.round(tot / 84) : tot,
    totalInr: isInr ? tot : tot * 84,
    items: row.items,
    shippingAddress: row.shippingAddress,
    giftNote: row.giftNote ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    paymentMethod: row.paymentMethod,
    serverVerified: true,
  };
}

function ResultContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const { getOrderBySessionId, orders, clearCart } = useStore();

  const localOrder = sessionId ? getOrderBySessionId(sessionId) : orders[0];
  const [serverOrder, setServerOrder] = useState<Order | null>(null);
  const [polling, setPolling] = useState(false);

  // Poll GET /api/stripe/session when redirected back from real Stripe Checkout
  useEffect(() => {
    if (localOrder || !sessionId || sessionId.startsWith("cs_demo_")) return;

    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;

    const check = async () => {
      attempts += 1;
      setPolling(true);
      try {
        const res = await fetch(
          `/api/stripe/session?session_id=${encodeURIComponent(sessionId)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.status === "fulfilled" && data?.order && !cancelled) {
            setServerOrder(mapServerOrder(data.order as ServerOrderRow));
            setPolling(false);
            clearCart();
            return;
          }
        } else if (res.status === 503 || res.status === 403 || res.status === 400) {
          setPolling(false);
          return;
        }
      } catch {
        // retry silently
      }

      if (!cancelled && attempts < 8) {
        timer = window.setTimeout(check, 2000);
      } else if (!cancelled) {
        setPolling(false);
      }
    };

    check();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [localOrder, sessionId, clearCart]);

  const order = localOrder ?? serverOrder;

  if (!order && polling) {
    return (
      <div className="px-4 lg:px-8 pt-16 pb-24 text-center max-w-[640px] mx-auto">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-fg mb-5" />
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(120px, 14vw)" }}
        >
          CONFIRMING
        </h1>
        <p className="mt-3 text-sm text-muted">
          Verifying your Stripe payment webhook and creating your immutable order snapshot…
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="px-4 lg:px-8 pt-12 pb-24 text-center">
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(160px, 16vw)" }}
        >
          NO SESSION
        </h1>
        <p className="mt-4 text-sm text-muted">
          We couldn’t locate that checkout session. Place an order from your bag to preview the receipt.
        </p>
        <Link
          href="/new-in"
          className={buttonClasses({ variant: "primary", className: "mt-8" })}
        >
          Return to storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-8 pt-8 pb-24 max-w-[920px] mx-auto">
      <Confetti />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-fg text-bg">
            <Check className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
            Order fulfilled · {order.orderNumber}
          </span>
        </div>

        {order.serverVerified && (
          <span className="inline-flex items-center gap-1.5 rounded-pill border border-line-soft px-3 py-1 text-[11px] font-semibold text-fg">
            <ShieldCheck className="h-3.5 w-3.5" /> Server-priced receipt
          </span>
        )}
      </div>

      <h1
        className="font-display-condensed text-fg"
        style={{ fontSize: "min(180px, 18vw)" }}
      >
        THANK YOU.
      </h1>

      <p className="mt-4 text-[15px] text-muted max-w-[56ch] leading-relaxed">
        Your checkout session was verified and converted into an immutable order snapshot
        on {formatOrderDate(order.createdAt)}. Receipt addressed to{" "}
        <span className="text-fg font-medium">{order.shippingAddress.email}</span>.
      </p>

      <div className="mt-10 rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line-soft text-xs text-muted">
          <div>
            <p className="uppercase tracking-[0.06em]">Checkout Session ID</p>
            <p className="font-mono text-fg mt-0.5 break-all">{order.sessionId}</p>
          </div>
          <div className="sm:text-right">
            <p className="uppercase tracking-[0.06em]">Shipping to</p>
            <p className="text-fg mt-0.5">
              {order.shippingAddress.fullName} · {order.shippingAddress.line1},{" "}
              {order.shippingAddress.city}, {order.shippingAddress.country}
            </p>
          </div>
        </div>

        {order.giftNote && (
          <div className="rounded-field border border-line-soft bg-bg/50 px-4 py-3 text-xs text-muted">
            <span className="font-semibold uppercase tracking-[0.06em] text-fg mr-2">
              Atelier Note:
            </span>
            “{order.giftNote}”
          </div>
        )}

        <ul className="divide-y divide-line-soft">
          {order.items.map((item, i) => (
            <li key={`${item.productId}-${i}`} className="flex items-center gap-4 py-4">
              <img
                src={item.image}
                alt={item.name}
                className="h-20 w-16 rounded-[14px] bg-photo object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-medium text-fg truncate">{item.name}</p>
                <p className="text-xs text-muted">
                  {item.colorName} · Size {item.size} · Qty {item.quantity}
                </p>
                {item.monogram && (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg mt-0.5">
                    Cuff Monogram · {item.monogram}
                  </p>
                )}
              </div>
              <span className="text-sm font-medium text-fg tabular-nums shrink-0">
                {formatMoney(
                  item.unitPriceUsd * item.quantity,
                  item.unitPriceInr * item.quantity,
                  order.currency
                )}
              </span>
            </li>
          ))}
        </ul>

        <div className="border-t border-line-soft pt-4 flex flex-col gap-2 text-sm">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="tabular-nums text-fg">
              {formatMoney(order.subtotalUsd, order.subtotalInr, order.currency)}
            </span>
          </div>
          {order.discountUsd > 0 && (
            <div className="flex justify-between text-muted">
              <span>Promo Discount ({order.promoCode})</span>
              <span className="tabular-nums text-fg">
                −{formatMoney(order.discountUsd, order.discountInr, order.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-muted">
            <span>Shipping</span>
            <span className="tabular-nums text-fg">
              {order.shippingUsd === 0
                ? "Free"
                : formatMoney(order.shippingUsd, order.shippingInr, order.currency)}
            </span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-fg pt-2 border-t border-line-soft">
            <span>Total Paid</span>
            <span className="tabular-nums">
              {formatMoney(order.totalUsd, order.totalInr, order.currency)}
            </span>
          </div>
        </div>
      </div>

      <div className="no-print mt-8 flex flex-wrap gap-3">
        <Link href="/orders" className={buttonClasses({ variant: "primary" })}>
          Track order history <ArrowRight className="h-4 w-4" />
        </Link>
        <Button type="button" variant="secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print / Save PDF invoice
        </Button>
        <Link href="/new-in" className={buttonClasses({ variant: "ghost" })}>
          Continue browsing
        </Link>
      </div>
    </div>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={<div className="px-8 py-20 text-sm text-muted">Loading receipt...</div>}>
      <ResultContent />
    </Suspense>
  );
}
