"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { BRAND, CATEGORIES } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";

export function Footer() {
  const { currency, setCurrency, principal, subscribeNewsletter } = useStore();
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const res = subscribeNewsletter(email);
    if (res.ok) {
      toast.success("Subscribed to the Atelier Dispatch.");
      setEmail("");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <footer
      className="mt-24 border-t border-line-soft bg-bg text-fg"
      style={{ paddingBottom: "calc(var(--cta-clearance, 0px) + 24px)" }}
    >
      <div className="px-4 lg:px-8 pt-14 pb-8">
        {/* Atelier Dispatch Newsletter Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-14 mb-14 border-b border-line-soft">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
              Atelier Dispatch
            </p>
            <h2 className="font-display-title text-[34px] sm:text-[42px] text-fg">
              FIRST ACCESS TO SMALL-BATCH CLOTH RUNS
            </h2>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-[440px] items-center gap-2"
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 h-12 rounded-pill bg-field px-5 text-sm text-fg placeholder:text-muted border border-line-soft focus:border-fg focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-1.5 rounded-pill bg-fg px-6 text-sm font-semibold text-bg hover:bg-hover active:scale-[0.97] transition-all shrink-0"
            >
              Join <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 pb-16 border-b border-line-soft">
          <div className="col-span-2 md:col-span-1 flex flex-col gap-3">
            <span className="font-wordmark text-[26px]">{BRAND.wordmark}</span>
            <p className="text-sm text-muted max-w-[30ch] leading-relaxed">
              {BRAND.tagline} {BRAND.subline}
            </p>
            <div className="mt-3 flex items-center gap-1 rounded-pill border border-line-soft p-1 w-fit">
              {(["USD", "INR"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "h-8 rounded-pill px-3.5 text-xs font-semibold transition-colors",
                    currency === c ? "bg-fg text-bg" : "text-fg hover:bg-card"
                  )}
                >
                  {c === "USD" ? "USD $" : "INR ₹"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Collection
            </h3>
            <ul className="flex flex-col gap-2 text-[14px]">
              <li>
                <Link href="/new-in" className="hover:underline underline-offset-4">
                  All Shirts
                </Link>
              </li>
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/${cat.slug}`} className="hover:underline underline-offset-4">
                    {cat.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/portfolio" className="hover:underline underline-offset-4">
                  Lookbook &amp; Atelier
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Client Care
            </h3>
            <ul className="flex flex-col gap-2 text-[14px]">
              <li>
                <Link href="/help/sizing" className="hover:underline underline-offset-4">
                  Size &amp; Fit Calculator
                </Link>
              </li>
              <li>
                <Link href="/help/shipping" className="hover:underline underline-offset-4">
                  Shipping &amp; Delivery
                </Link>
              </li>
              <li>
                <Link href="/help/returns" className="hover:underline underline-offset-4">
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link href="/help/care" className="hover:underline underline-offset-4">
                  Garment Care
                </Link>
              </li>
              <li>
                <Link href="/help/contact" className="hover:underline underline-offset-4">
                  Contact Atelier
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Account &amp; Studio
            </h3>
            <ul className="flex flex-col gap-2 text-[14px]">
              <li>
                <Link
                  href={principal ? "/orders" : "/login"}
                  className="hover:underline underline-offset-4"
                >
                  {principal ? "Order History" : "Sign in"}
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:underline underline-offset-4">
                  Saved Pieces
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:underline underline-offset-4">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:underline underline-offset-4">
                  Admin Operations Studio
                </Link>
              </li>
              <li className="pt-2 text-xs text-muted">{BRAND.email}</li>
              <li className="text-xs text-muted">{BRAND.location}</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 overflow-hidden select-none" aria-hidden="true">
          <div
            className="font-display-condensed text-center tracking-[-0.02em] leading-[0.78] text-fg w-full"
            style={{ fontSize: "min(380px, 26vw)" }}
          >
            {BRAND.wordmark}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>© {new Date().getFullYear()} {BRAND.name} Shirt House. Demo storefront &amp; portfolio.</p>
          <p>Next.js App Router · Server-Priced API · {BRAND.instagram}</p>
        </div>
      </div>
    </footer>
  );
}
