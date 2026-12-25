"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  FREE_SHIPPING_THRESHOLD_INR,
  FREE_SHIPPING_THRESHOLD_USD,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
  formatMoney,
} from "@/constants/store";
import { EASE_DRAWER } from "@/lib/motion";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { buttonClasses } from "@/components/ui/Button";
import { toast } from "sonner";

export function BagDrawer() {
  const {
    bagOpen,
    setBagOpen,
    cart,
    cartCount,
    promoCode,
    appliedPromoLabel,
    discountUsd,
    discountInr,
    cartSubtotalUsd,
    cartSubtotalInr,
    shippingUsd,
    shippingInr,
    cartTotalUsd,
    cartTotalInr,
    currency,
    getProductById,
    updateCartQuantity,
    removeFromCart,
    applyPromoCode,
    clearPromoCode,
  } = useStore();

  const [promoInput, setPromoInput] = useState("");

  useEffect(() => {
    if (!bagOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBagOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [bagOpen, setBagOpen]);

  const freeProgress =
    shippingUsd === 0 && cart.length > 0
      ? 100
      : currency === "INR"
      ? Math.min(100, Math.round(((cartSubtotalInr - discountInr) / FREE_SHIPPING_THRESHOLD_INR) * 100))
      : Math.min(100, Math.round(((cartSubtotalUsd - discountUsd) / FREE_SHIPPING_THRESHOLD_USD) * 100));

  const remainingUsd = Math.max(0, FREE_SHIPPING_THRESHOLD_USD - (cartSubtotalUsd - discountUsd));
  const remainingInr = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - (cartSubtotalInr - discountInr));

  const handlePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    if (res.ok) {
      toast.success(`Applied ${promoInput.trim().toUpperCase()} — ${res.label}`);
      setPromoInput("");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <AnimatePresence>
      {bagOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setBagOpen(false)}
            className="fixed inset-0 z-50 bg-scrim"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.42, ease: EASE_DRAWER }}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-[460px] flex-col bg-panel border-l border-line-soft"
            style={{ boxShadow: "var(--shadow-drawer)" }}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-line-soft shrink-0">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display-title text-[30px] text-fg">BAG</h2>
                <span className="text-sm text-muted tabular-nums">
                  <RollingNumber value={cartCount} /> {cartCount === 1 ? "piece" : "pieces"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close bag"
                className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-fg hover:bg-card transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="px-6 py-3 border-b border-line-soft bg-bg/40 shrink-0">
                <p className="text-xs text-muted mb-2">
                  {freeProgress >= 100
                    ? "Complimentary express shipping unlocked."
                    : `Add ${formatMoney(remainingUsd, remainingInr, currency)} more for complimentary express shipping.`}
                </p>
                <div className="h-1 w-full rounded-pill bg-line-soft overflow-hidden">
                  <div
                    className="h-full bg-fg transition-all duration-350 ease-out"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <div className="h-16 w-16 rounded-pill border border-line-soft flex items-center justify-center mb-5 text-muted">
                    <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
                  </div>
                  <p className="font-display-title text-[28px] text-fg">
                    YOUR BAG IS EMPTY
                  </p>
                  <p className="mt-2 text-sm text-muted max-w-[28ch]">
                    Explore crisp poplins, Belgian flax linen, and structured twill overshirts.
                  </p>
                  <Link
                    href="/new-in"
                    onClick={() => setBagOpen(false)}
                    className={buttonClasses({ variant: "primary", className: "mt-6" })}
                  >
                    Browse shirts
                  </Link>
                </div>
              ) : (
                <ul className="flex flex-col divide-y divide-line-soft">
                  {cart.map((item, idx) => {
                    const product = getProductById(item.productId);
                    if (!product) return null;
                    const cw =
                      product.colorways.find((c) => c.name === item.colorName) ??
                      product.colorways[0];
                    const img = cw.images[0];
                    const maxStock = cw.stock[item.size] ?? 10;
                    const unitUsd = product.priceUsd + (item.monogram ? MONOGRAM_FEE_USD : 0);
                    const unitInr = product.priceInr + (item.monogram ? MONOGRAM_FEE_INR : 0);

                    return (
                      <motion.li
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx, 6) * 0.045, duration: 0.25 }}
                        className="flex gap-4 py-4"
                      >
                        <Link
                          href={`/${product.category}/${product.slug}?variant=${encodeURIComponent(cw.name)}`}
                          onClick={() => setBagOpen(false)}
                          className="h-24 w-[76px] rounded-[16px] bg-photo overflow-hidden shrink-0"
                        >
                          <img src={img} alt={product.name} className="h-full w-full object-cover" />
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/${product.category}/${product.slug}?variant=${encodeURIComponent(cw.name)}`}
                                onClick={() => setBagOpen(false)}
                                className="text-[15px] font-medium text-fg hover:underline underline-offset-4 truncate block"
                              >
                                {product.name}
                              </Link>
                              <p className="text-[13px] text-muted mt-0.5">
                                {cw.name} · Size {item.size}
                              </p>
                              {item.monogram && (
                                <span className="mt-1 inline-flex items-center rounded-pill border border-line-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-fg">
                                  Monogram · {item.monogram}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                removeFromCart(item.id);
                                toast("Removed from bag");
                              }}
                              aria-label={`Remove ${product.name}`}
                              className="p-1.5 rounded-pill text-muted hover:text-fg hover:bg-card transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center rounded-pill border border-line-soft p-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="h-7 w-7 flex items-center justify-center rounded-pill text-fg hover:bg-card"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                <RollingNumber value={item.quantity} />
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= maxStock}
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="h-7 w-7 flex items-center justify-center rounded-pill text-fg hover:bg-card disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <span className="text-[14px] font-medium text-fg tabular-nums">
                              <RollingNumber
                                value={unitUsd * item.quantity}
                                display={formatMoney(
                                  unitUsd * item.quantity,
                                  unitInr * item.quantity,
                                  currency
                                )}
                              />
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="px-6 py-5 border-t border-line-soft bg-panel shrink-0 flex flex-col gap-3">
                {/* Inline promo code field */}
                {promoCode && appliedPromoLabel ? (
                  <div className="flex items-center justify-between rounded-pill bg-card px-3.5 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                      <Tag className="h-3.5 w-3.5" /> {promoCode} · {appliedPromoLabel}
                    </span>
                    <button
                      type="button"
                      onClick={clearPromoCode}
                      className="text-muted hover:text-fg font-medium"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromo} className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. SELAVA10)"
                      className="flex-1 h-10 rounded-pill bg-field px-4 text-xs text-fg placeholder:text-muted border border-line-soft focus:border-fg focus:outline-none uppercase"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-pill border border-line px-4 text-xs font-semibold text-fg hover:border-fg"
                    >
                      Apply
                    </button>
                  </form>
                )}

                <div className="flex justify-between text-sm text-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-fg font-medium">
                    {formatMoney(cartSubtotalUsd, cartSubtotalInr, currency)}
                  </span>
                </div>
                {discountUsd > 0 && (
                  <div className="flex justify-between text-sm text-muted">
                    <span>Discount ({promoCode})</span>
                    <span className="tabular-nums text-fg">
                      −{formatMoney(discountUsd, discountInr, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-muted">
                  <span>Shipping</span>
                  <span className="tabular-nums text-fg">
                    {shippingUsd === 0
                      ? "Free"
                      : formatMoney(shippingUsd, shippingInr, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[16px] font-semibold text-fg pt-2 border-t border-line-soft">
                  <span>Total</span>
                  <span className="tabular-nums">
                    <RollingNumber
                      value={cartTotalUsd}
                      display={formatMoney(cartTotalUsd, cartTotalInr, currency)}
                    />
                  </span>
                </div>

                <Link
                  href="/cart"
                  onClick={() => setBagOpen(false)}
                  className={buttonClasses({ variant: "primary", size: "lg", className: "w-full mt-1" })}
                >
                  Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
