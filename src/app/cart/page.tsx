"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useStore, type ServerCheckoutReceipt } from "@/context/StoreContext";
import {
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
  formatMoney,
} from "@/constants/store";
import { Button, buttonClasses } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";

const shippingSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a contact phone number"),
  line1: z.string().min(4, "Enter street address"),
  line2: z.string().optional(),
  city: z.string().min(2, "Enter city"),
  state: z.string().min(2, "Enter state or province"),
  postalCode: z.string().min(3, "Enter postal code"),
  country: z.string().min(2, "Enter country"),
});

export default function CartPage() {
  const router = useRouter();
  const {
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
    principal,
    getProductById,
    updateCartQuantity,
    removeFromCart,
    applyPromoCode,
    clearPromoCode,
    placeOrder,
  } = useStore();

  const [form, setForm] = useState({
    fullName: principal?.name ?? "",
    email: principal?.email ?? "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });
  const [promoInput, setPromoInput] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [stripeLive, setStripeLive] = useState(false);
  const [razorpayLive, setRazorpayLive] = useState(false);

  React.useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        setRazorpayLive(Boolean(d?.capabilities?.razorpayCheckout));
        setStripeLive(Boolean(d?.capabilities?.stripeCheckout));
      })
      .catch(() => {
        setRazorpayLive(false);
        setStripeLive(false);
      });
  }, []);

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    if (res.ok) {
      toast.success(`Applied ${promoInput.trim().toUpperCase()} — ${res.label}`);
      setPromoInput("");
    } else {
      toast.error(res.error);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = shippingSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please check the highlighted shipping fields.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        currency,
        promoCode: promoCode || undefined,
        giftNote: giftNote.trim() || undefined,
        shippingAddress: parsed.data,
        items: cart.map((item) => {
          const p = getProductById(item.productId);
          return {
            productId: item.productId,
            colorName: item.colorName,
            size: item.size,
            quantity: item.quantity,
            monogram: item.monogram,
            clientFallback: p
              ? { name: p.name, priceUsd: p.priceUsd, priceInr: p.priceInr }
              : undefined,
          };
        }),
      };

      // Live Razorpay Checkout (India-first: UPI, GPay, PhonePe, RuPay, Cards, NetBanking)
      if (razorpayLive) {
        const sdkOk = await loadRazorpayScript();
        if (!sdkOk) {
          toast.error("Could not load Razorpay Checkout SDK. Check your connection.");
          setSubmitting(false);
          return;
        }
        const orderRes = await fetch("/api/razorpay/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, currency: "INR" }),
        });
        const orderData = await orderRes.json().catch(() => ({}));
        if (!orderRes.ok || !orderData?.orderId) {
          toast.error(orderData?.message ?? orderData?.error ?? "Could not create Razorpay order.");
          setSubmitting(false);
          return;
        }

        type RzpResponse = {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        };
        const RzpCtor = (
          window as unknown as {
            Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
          }
        ).Razorpay;

        const rzp = new RzpCtor({
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "SELAVA",
          description: `Order · ${cartCount} shirt${cartCount === 1 ? "" : "s"}`,
          order_id: orderData.orderId,
          prefill: orderData.prefill,
          theme: { color: "#111214" },
          modal: {
            ondismiss: () => setSubmitting(false),
          },
          handler: async (resp: RzpResponse) => {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(resp),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (verifyRes.ok && verifyData?.verified) {
              router.push(`/result?session_id=${encodeURIComponent(verifyData.sessionId)}`);
            } else {
              toast.error(verifyData?.error ?? "Payment verification failed.");
              setSubmitting(false);
            }
          },
        });
        rzp.open();
        return;
      }

      // Live Stripe Checkout Session when STRIPE_SECRET_KEY is configured
      if (stripeLive) {
        const stripeRes = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const stripeData = await stripeRes.json().catch(() => ({}));
        if (stripeRes.ok && stripeData?.url) {
          window.location.href = stripeData.url;
          return;
        }
        toast.error(stripeData?.message ?? stripeData?.error ?? "Stripe Checkout failed.");
        setSubmitting(false);
        return;
      }

      // Server-priced demo fallback when Stripe keys aren't set yet
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let serverReceipt: ServerCheckoutReceipt | undefined;
      if (res.ok) {
        serverReceipt = (await res.json()) as ServerCheckoutReceipt;
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData?.error ?? "Server checkout validation failed.");
        setSubmitting(false);
        return;
      }

      const order = placeOrder(parsed.data, {
        paymentMethod: "Card · Server-Verified Session",
        giftNote: giftNote.trim() || undefined,
        serverReceipt,
      });

      if (order) {
        router.push(`/result?session_id=${encodeURIComponent(order.sessionId)}`);
      } else {
        setSubmitting(false);
        toast.error("Could not create order snapshot.");
      }
    } catch {
      // Offline / unexpected network fallback preserves clean local demo UX
      const order = placeOrder(parsed.data, {
        paymentMethod: "Card · Local Demo Session",
        giftNote: giftNote.trim() || undefined,
      });
      if (order) {
        router.push(`/result?session_id=${encodeURIComponent(order.sessionId)}`);
      } else {
        setSubmitting(false);
      }
    }
  };

  if (cart.length === 0) {
    return (
      <div className="px-4 lg:px-8 pt-6 pb-24">
        <h1
          className="font-display-condensed text-fg pb-10 border-b border-line-soft"
          style={{ fontSize: "min(200px, 18vw)" }}
        >
          BAG
        </h1>
        <div className="py-24 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-pill border border-line-soft flex items-center justify-center mb-5 text-muted">
            <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <p className="font-display-title text-[34px] text-fg">YOUR BAG IS EMPTY</p>
          <p className="mt-2 text-sm text-muted max-w-[34ch]">
            Add a shirt from the collection to preview server-priced checkout, promo codes, and order tracking.
          </p>
          <Link
            href="/new-in"
            className={buttonClasses({ variant: "primary", className: "mt-6" })}
          >
            Browse shirts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-8 pt-6 pb-24">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-10 border-b border-line-soft">
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(190px, 18vw)" }}
        >
          BAG
        </h1>
        <span className="text-lg font-medium text-muted tabular-nums">
          <RollingNumber value={cartCount} /> {cartCount === 1 ? "piece" : "pieces"}
        </span>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Cart Lines + Gift Note */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex flex-col divide-y divide-line-soft border-b border-line-soft">
            {cart.map((item) => {
              const product = getProductById(item.productId);
              if (!product) return null;
              const cw =
                product.colorways.find((c) => c.name === item.colorName) ??
                product.colorways[0];
              const maxStock = cw.stock[item.size] ?? 10;
              const unitUsd = product.priceUsd + (item.monogram ? MONOGRAM_FEE_USD : 0);
              const unitInr = product.priceInr + (item.monogram ? MONOGRAM_FEE_INR : 0);

              return (
                <div key={item.id} className="flex gap-5 py-6">
                  <Link
                    href={`/${product.category}/${product.slug}?variant=${encodeURIComponent(cw.name)}`}
                    className="h-32 w-24 sm:h-36 sm:w-28 rounded-[18px] bg-photo overflow-hidden shrink-0"
                  >
                    <img
                      src={cw.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          href={`/${product.category}/${product.slug}`}
                          className="text-lg font-medium text-fg hover:underline underline-offset-4"
                        >
                          {product.name}
                        </Link>
                        <p className="text-sm text-muted capitalize mt-0.5">
                          {product.category} · {cw.name} · Size {item.size}
                        </p>
                        {item.monogram && (
                          <span className="mt-1.5 inline-flex items-center rounded-pill border border-line-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-fg">
                            Cuff Monogram · {item.monogram} (+
                            {formatMoney(MONOGRAM_FEE_USD, MONOGRAM_FEE_INR, currency)})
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
                        className="h-9 w-9 inline-flex items-center justify-center rounded-pill text-muted hover:text-fg hover:bg-card"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-4">
                      <div className="inline-flex items-center rounded-pill border border-line-soft p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="h-8 w-8 flex items-center justify-center rounded-pill text-fg hover:bg-card"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold tabular-nums">
                          <RollingNumber value={item.quantity} />
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= maxStock}
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="h-8 w-8 flex items-center justify-center rounded-pill text-fg hover:bg-card disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-[18px] font-medium text-fg tabular-nums">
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
                </div>
              );
            })}
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
              Optional Gift or Atelier Note
            </span>
            <textarea
              rows={2}
              maxLength={240}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder="Include a handwritten note inside the cotton dust bag..."
              className="rounded-field bg-field p-4 text-sm text-fg placeholder:text-muted/70 border border-line-soft focus:border-fg focus:outline-none resize-none"
            />
          </label>
        </div>

        {/* Right: Shipping, Promo & Server-Priced Checkout */}
        <div className="lg:col-span-5 rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="font-display-title text-[30px] text-fg">CHECKOUT</h2>
            <span className="inline-flex items-center gap-1 rounded-pill border border-line-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              <Lock className="h-3 w-3" /> Server-Priced
            </span>
          </div>

          <p className="text-xs text-muted leading-relaxed flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-fg mt-0.5" />
            <span>
              {razorpayLive
                ? "Prices & promo codes are verified server-side and charged securely in INR via Razorpay (UPI, GPay, PhonePe, Cards, NetBanking)."
                : stripeLive
                ? "Prices & promo codes are verified server-side before redirecting to Stripe Checkout."
                : "Prices & promo codes are verified on /api/checkout before generating your order snapshot. No real card is charged."}
            </span>
          </p>

          {/* Promo code block */}
          {promoCode && appliedPromoLabel ? (
            <div className="flex items-center justify-between rounded-pill bg-card px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                <Tag className="h-3.5 w-3.5" /> {promoCode} · {appliedPromoLabel}
              </span>
              <button
                type="button"
                onClick={clearPromoCode}
                className="text-muted hover:text-fg font-semibold"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Code: SELAVA10, ATELIER15, FREESHIP"
                className="flex-1 h-11 rounded-pill bg-field px-4 text-xs text-fg placeholder:text-muted border border-line-soft focus:border-fg focus:outline-none uppercase"
              />
              <button
                type="submit"
                className="h-11 rounded-pill border border-line px-4 text-xs font-semibold text-fg hover:border-fg"
              >
                Apply
              </button>
            </form>
          )}

          <form onSubmit={handleCheckout} noValidate className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Field
                label="Full name"
                value={form.fullName}
                error={errors.fullName}
                onChange={(v) => handleField("fullName", v)}
                className="sm:col-span-2"
                placeholder="Aarav Mehta"
              />
              <Field
                label="Email"
                type="email"
                value={form.email}
                error={errors.email}
                onChange={(v) => handleField("email", v)}
                placeholder="you@example.com"
              />
              <Field
                label="Phone"
                type="tel"
                value={form.phone}
                error={errors.phone}
                onChange={(v) => handleField("phone", v)}
                placeholder="+91 98765 43210"
              />
              <Field
                label="Street address"
                value={form.line1}
                error={errors.line1}
                onChange={(v) => handleField("line1", v)}
                className="sm:col-span-2"
                placeholder="12 C-Scheme, Ashok Nagar"
              />
              <Field
                label="City"
                value={form.city}
                error={errors.city}
                onChange={(v) => handleField("city", v)}
                placeholder="Jaipur"
              />
              <Field
                label="State"
                value={form.state}
                error={errors.state}
                onChange={(v) => handleField("state", v)}
                placeholder="Rajasthan"
              />
              <Field
                label="Postal code"
                value={form.postalCode}
                error={errors.postalCode}
                onChange={(v) => handleField("postalCode", v)}
                placeholder="302001"
              />
              <Field
                label="Country"
                value={form.country}
                error={errors.country}
                onChange={(v) => handleField("country", v)}
                placeholder="India"
              />
            </div>

            <div className="border-t border-line-soft pt-4 flex flex-col gap-2 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-fg">
                  {formatMoney(cartSubtotalUsd, cartSubtotalInr, currency)}
                </span>
              </div>
              {discountUsd > 0 && (
                <div className="flex justify-between text-muted">
                  <span>Discount ({promoCode})</span>
                  <span className="tabular-nums text-fg">
                    −{formatMoney(discountUsd, discountInr, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span className="tabular-nums text-fg">
                  {shippingUsd === 0
                    ? "Free"
                    : formatMoney(shippingUsd, shippingInr, currency)}
                </span>
              </div>
              <div className="flex justify-between text-[18px] font-semibold text-fg pt-2 border-t border-line-soft">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatMoney(cartTotalUsd, cartTotalInr, currency)}
                </span>
              </div>
            </div>

            <Button type="submit" size="lg" busy={submitting} className="w-full h-[60px]">
              {submitting
                ? razorpayLive
                  ? "Opening Razorpay Checkout…"
                  : stripeLive
                  ? "Redirecting to Stripe Checkout…"
                  : "Verifying on /api/checkout…"
                : razorpayLive
                ? `Pay with Razorpay — ${formatMoney(cartTotalUsd, cartTotalInr, "INR")}`
                : stripeLive
                ? `Pay with Stripe — ${formatMoney(cartTotalUsd, cartTotalInr, currency)}`
                : `Place demo order — ${formatMoney(cartTotalUsd, cartTotalInr, currency)}`}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <span className="text-xs font-medium text-fg">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`h-[48px] rounded-field bg-field px-4 text-sm text-fg placeholder:text-muted/70 border transition-shadow focus:outline-none focus:ring-4 focus:ring-ring ${
          error ? "border-err-line" : "border-line-soft focus:border-fg"
        }`}
      />
      {error && <span className="text-xs text-err-fg">{error}</span>}
    </label>
  );
}
