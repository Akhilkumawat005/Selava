"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
  ArrowUpRight,
} from "lucide-react";
import { BRAND, CATEGORIES } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";
import { EASE_DRAWER } from "@/lib/motion";
import { RollingNumber } from "@/components/ui/RollingNumber";

const NAV_LINKS = [
  { href: "/new-in", label: "All" },
  { href: "/poplin", label: "Poplin" },
  { href: "/linen", label: "Linen" },
  { href: "/overshirts", label: "Overshirts" },
  { href: "/oxford", label: "Oxford" },
  { href: "/portfolio", label: "Portfolio" },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    cartCount,
    wishlist,
    principal,
    setBagOpen,
    setSearchOpen,
    products,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll when full-screen mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const isActive = (href: string) => {
    if (href === "/new-in") return pathname === "/new-in";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Desktop Floating Glass Pill (DESIGN.md: zero opaque bar behind it!) */}
      <header className="sticky top-0 z-40 pointer-events-none hidden lg:flex justify-center pt-4 pb-2 px-8">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto glass-pill flex items-center gap-1 rounded-pill p-1.5 border border-line-soft"
        >
          <Link
            href="/"
            className="font-wordmark px-4 py-2 text-[24px] tracking-tight text-fg hover:opacity-75 transition-opacity"
          >
            {BRAND.wordmark}
          </Link>

          <div className="mx-1 h-5 w-px bg-line-soft" aria-hidden="true" />

          <ul className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "inline-flex h-10 items-center rounded-pill px-4 text-[14px] font-medium transition-colors duration-220 ease-out whitespace-nowrap",
                      active
                        ? "bg-fg text-bg"
                        : "text-fg hover:bg-card"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mx-1 h-5 w-px bg-line-soft" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search shirts (Cmd+K)"
            title="Search (⌘K or /)"
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-fg hover:bg-card transition-colors"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>

          <Link
            href="/wishlist"
            aria-label={`Wishlist (${wishlist.length})`}
            title="Wishlist"
            className={cn(
              "relative inline-flex h-10 w-10 items-center justify-center rounded-pill text-fg hover:bg-card transition-colors",
              pathname === "/wishlist" && "bg-fg text-bg hover:bg-hover"
            )}
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {wishlist.length > 0 && (
              <span
                className={cn(
                  "absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-pill px-1 text-[10px] font-semibold tabular-nums",
                  pathname === "/wishlist" ? "bg-bg text-fg" : "bg-fg text-bg"
                )}
              >
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            href={principal ? "/orders" : "/login"}
            aria-label={principal ? `Account: ${principal.name}` : "Sign in"}
            title={principal ? `${principal.name} · Account` : "Sign in"}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-pill text-fg hover:bg-card transition-colors",
              (pathname.startsWith("/orders") ||
                pathname.startsWith("/login") ||
                pathname.startsWith("/admin")) &&
                "bg-fg text-bg hover:bg-hover"
            )}
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-fg hover:bg-card transition-colors"
          >
            {theme === "light" ? (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            ) : (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            data-bag-target="desktop"
            onClick={() => setBagOpen(true)}
            className="ml-1 inline-flex h-10 items-center gap-2 rounded-pill bg-fg px-5 text-[14px] font-semibold text-bg hover:bg-hover active:scale-[0.97] transition-all duration-120 ease-out"
          >
            <span>Bag</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <RollingNumber value={cartCount} />
          </button>
        </nav>
      </header>

      {/* Mobile Sticky 56px Bar */}
      <header className="sticky top-0 z-40 flex lg:hidden h-14 items-center justify-between px-4 bg-bg/85 backdrop-blur-xl border-b border-line-soft">
        <Link
          href="/"
          className="font-wordmark text-[24px] tracking-tight text-fg"
        >
          {BRAND.wordmark}
        </Link>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search shirts"
            className="inline-flex h-11 w-11 items-center justify-center rounded-pill text-fg"
          >
            <Search className="h-[19px] w-[19px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-pill text-fg"
          >
            {theme === "light" ? (
              <Moon className="h-[19px] w-[19px]" strokeWidth={1.75} />
            ) : (
              <Sun className="h-[19px] w-[19px]" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            data-bag-target="mobile"
            onClick={() => setBagOpen(true)}
            aria-label={`Open bag (${cartCount} items)`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-pill text-fg"
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-pill bg-fg px-1 text-[10px] font-semibold text-bg tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-pill text-fg"
          >
            <Menu className="h-[20px] w-[20px]" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Mobile Full-Screen Sheet Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: EASE_DRAWER }}
            className="fixed inset-0 z-50 flex flex-col bg-panel overflow-y-auto lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="flex h-14 items-center justify-between px-4 border-b border-line-soft shrink-0">
              <span className="font-wordmark text-[24px] text-fg">{BRAND.wordmark}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-pill text-fg hover:bg-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col flex-1 px-4 py-6 gap-8">
              <nav className="flex flex-col divide-y divide-line-soft">
                <Link
                  href="/new-in"
                  className="flex items-center justify-between py-4"
                >
                  <span className="font-display-condensed text-[46px] text-fg">ALL SHIRTS</span>
                  <ArrowUpRight className="h-7 w-7 text-fg" />
                </Link>
                {CATEGORIES.map((cat) => {
                  const thumb = products.find((p) => p.category === cat.slug)?.colorways[0]
                    ?.images[0];
                  return (
                    <Link
                      key={cat.slug}
                      href={`/${cat.slug}`}
                      className="flex items-center justify-between py-3.5 gap-3"
                    >
                      <span className="font-display-condensed text-[46px] text-fg">
                        {cat.headline}
                      </span>
                      {thumb && (
                        <img
                          src={thumb}
                          alt=""
                          className="h-14 w-11 rounded-[12px] object-cover bg-photo shrink-0"
                        />
                      )}
                    </Link>
                  );
                })}
                <Link
                  href="/portfolio"
                  className="flex items-center justify-between py-4"
                >
                  <span className="font-display-condensed text-[46px] text-fg">PORTFOLIO</span>
                  <ArrowUpRight className="h-7 w-7 text-fg" />
                </Link>
              </nav>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/wishlist"
                  className="flex items-center justify-between rounded-[20px] border border-line-soft p-4 text-sm font-medium text-fg"
                >
                  <span>Wishlist</span>
                  <span className="tabular-nums text-muted">{wishlist.length}</span>
                </Link>
                <Link
                  href={principal ? "/orders" : "/login"}
                  className="flex items-center justify-between rounded-[20px] border border-line-soft p-4 text-sm font-medium text-fg"
                >
                  <span>{principal ? "Account" : "Sign in"}</span>
                  <ArrowUpRight className="h-4 w-4 text-muted" />
                </Link>
                <Link
                  href="/admin"
                  className="flex items-center justify-between rounded-[20px] border border-line-soft p-4 text-sm font-medium text-fg"
                >
                  <span>Admin Studio</span>
                  <ArrowUpRight className="h-4 w-4 text-muted" />
                </Link>
                <Link
                  href="/help/sizing"
                  className="flex items-center justify-between rounded-[20px] border border-line-soft p-4 text-sm font-medium text-fg"
                >
                  <span>Size Guide</span>
                  <ArrowUpRight className="h-4 w-4 text-muted" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
