"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";
import { authClient } from "@/lib/auth/client";
import type {
  CartItem,
  CurrencyCode,
  Order,
  OrderLineSnapshot,
  Principal,
  Product,
  ShippingAddress,
  SizeCode,
  WishlistItem,
} from "@/types/store";
import {
  calculateTotals,
  findPromo,
  MONOGRAM_FEE_INR,
  MONOGRAM_FEE_USD,
} from "@/constants/store";

const STORAGE_KEYS = {
  products: "selava:catalog:v1",
  cart: "selava:cart:v1",
  wishlist: "selava:wishlist:v1",
  orders: "selava:orders:v1",
  principal: "selava:principal:v1",
  currency: "selava:currency:v1",
  theme: "selava:theme:v1",
  promo: "selava:promo:v1",
  recent: "selava:recent:v1",
  newsletter: "selava:newsletter:v1",
};

interface DemoUserRecord extends Principal {
  passwordHash: string;
}

const USERS_KEY = "selava:users:v1";

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `demo_${(h >>> 0).toString(16)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

const SEED_ADMIN_PRINCIPAL: Principal = {
  id: "usr_admin_selava",
  email: "admin@selava-example.com",
  name: "SELAVA Studio Admin",
  role: "admin",
  verified: true,
  createdAt: "2026-01-15T09:00:00.000Z",
};

export interface ServerCheckoutReceipt {
  sessionId: string;
  orderNumber: string;
  serverVerified: boolean;
  promoCode?: string;
  subtotalUsd: number;
  subtotalInr: number;
  discountUsd: number;
  discountInr: number;
  shippingUsd: number;
  shippingInr: number;
  totalUsd: number;
  totalInr: number;
}

interface StoreContextValue {
  hydrated: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  // Catalog
  products: Product[];
  allProductsIncludingArchived: Product[];
  getProductBySlug: (slug: string) => Product | undefined;
  getProductById: (id: string) => Product | undefined;
  createProduct: (product: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  archiveProduct: (id: string, archived: boolean) => void;
  resetCatalog: () => void;
  // Recently viewed
  recentlyViewedIds: string[];
  markViewed: (productId: string) => void;
  // Identity
  principal: Principal | null;
  signIn: (email: string, password: string) => { ok: true; principal: Principal } | { ok: false; error: string };
  register: (name: string, email: string, password: string) => { ok: true; principal: Principal } | { ok: false; error: string };
  signInAsDemoAdmin: () => Principal;
  signOut: () => void;
  updateProfileName: (name: string) => void;
  // Cart + Promo
  cart: CartItem[];
  cartCount: number;
  promoCode: string;
  appliedPromoLabel: string | null;
  discountUsd: number;
  discountInr: number;
  cartSubtotalUsd: number;
  cartSubtotalInr: number;
  shippingUsd: number;
  shippingInr: number;
  cartTotalUsd: number;
  cartTotalInr: number;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  addToCart: (
    productId: string,
    colorName: string,
    size: SizeCode,
    qty?: number,
    monogram?: string
  ) => CartItem | null;
  updateCartQuantity: (lineId: string, quantity: number) => void;
  removeFromCart: (lineId: string) => void;
  clearCart: () => void;
  applyPromoCode: (raw: string) => { ok: true; label: string } | { ok: false; error: string };
  clearPromoCode: () => void;
  // Wishlist
  wishlist: WishlistItem[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string, colorName: string) => boolean;
  // Newsletter
  subscribeNewsletter: (email: string) => { ok: true } | { ok: false; error: string };
  // Orders
  orders: Order[];
  placeOrder: (
    address: ShippingAddress,
    options?: {
      paymentMethod?: string;
      giftNote?: string;
      serverReceipt?: ServerCheckoutReceipt;
    }
  ) => Order | null;
  advanceOrderStatus: (orderId: string) => void;
  getOrderBySessionId: (sessionId: string) => Order | undefined;
  getOrderById: (id: string) => Order | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");
  const [allProducts, setAllProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [principal, setPrincipal] = useState<Principal | null>(null);
  const [promoCode, setPromoCode] = useState<string>("");
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [subscribers, setSubscribers] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync live Better Auth session from Postgres directly into `principal`
  const { data: authSession } = authClient.useSession();

  useEffect(() => {
    if (authSession?.user) {
      const u = authSession.user as {
        id: string;
        email: string;
        name: string;
        role?: string;
        emailVerified?: boolean;
        createdAt?: string | Date;
      };
      setPrincipal({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role === "admin" ? "admin" : "customer",
        verified: Boolean(u.emailVerified),
        createdAt:
          u.createdAt instanceof Date
            ? u.createdAt.toISOString()
            : String(u.createdAt ?? new Date().toISOString()),
      });
    }
  }, [authSession]);

  useEffect(() => {
    const savedTheme = readJson<"light" | "dark">(STORAGE_KEYS.theme, "light");
    const initialTheme = document.documentElement.classList.contains("dark")
      ? "dark"
      : savedTheme;
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    setCurrencyState(readJson<CurrencyCode>(STORAGE_KEYS.currency, "USD"));
    const storedCatalog = readJson<Product[] | null>(STORAGE_KEYS.products, null);
    if (storedCatalog && Array.isArray(storedCatalog) && storedCatalog.length > 0) {
      setAllProducts(storedCatalog);
    }
    setCart(readJson<CartItem[]>(STORAGE_KEYS.cart, []));
    setWishlist(readJson<WishlistItem[]>(STORAGE_KEYS.wishlist, []));
    setOrders(readJson<Order[]>(STORAGE_KEYS.orders, []));
    setPrincipal(readJson<Principal | null>(STORAGE_KEYS.principal, null));
    setPromoCode(readJson<string>(STORAGE_KEYS.promo, ""));
    setRecentlyViewedIds(readJson<string[]>(STORAGE_KEYS.recent, []));
    setSubscribers(readJson<string[]>(STORAGE_KEYS.newsletter, []));

    const users = readJson<DemoUserRecord[]>(USERS_KEY, []);
    if (!users.some((u) => u.email === SEED_ADMIN_PRINCIPAL.email)) {
      const next: DemoUserRecord[] = [
        { ...SEED_ADMIN_PRINCIPAL, passwordHash: simpleHash("selava-admin") },
        {
          id: "usr_shopper_demo",
          email: "demo@selava-example.com",
          name: "Aarav Mehta",
          role: "customer",
          verified: true,
          createdAt: "2026-03-04T11:30:00.000Z",
          passwordHash: simpleHash("selava-demo"),
        },
        ...users,
      ];
      writeJson(USERS_KEY, next);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "/" && !isTyping && !searchOpen && !bagOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, bagOpen]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.products, allProducts);
  }, [allProducts, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.cart, cart);
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.wishlist, wishlist);
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.orders, orders);
  }, [orders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.principal, principal);
  }, [principal, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.promo, promoCode);
  }, [promoCode, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.recent, recentlyViewedIds);
  }, [recentlyViewedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEYS.newsletter, subscribers);
  }, [subscribers, hydrated]);

  const toggleTheme = useCallback(() => {
    const next = theme === "light" ? "dark" : "light";
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.classList.toggle("dark", next === "dark");
    setTheme(next);
    writeJson(STORAGE_KEYS.theme, next);
    void window.getComputedStyle(root).color;
    requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  }, [theme]);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    writeJson(STORAGE_KEYS.currency, c);
  }, []);

  const products = useMemo(
    () => allProducts.filter((p) => !p.archived),
    [allProducts]
  );

  const getProductBySlug = useCallback(
    (slug: string) => products.find((p) => p.slug === slug),
    [products]
  );

  const getProductById = useCallback(
    (id: string) => allProducts.find((p) => p.id === id),
    [allProducts]
  );

  const markViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 6);
      if (next.length === prev.length && next.every((v, i) => v === prev[i])) {
        return prev;
      }
      return next;
    });
  }, []);

  const createProduct = useCallback(
    (draft: Omit<Product, "id" | "createdAt">): Product => {
      const created: Product = {
        ...draft,
        id: `sel_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      setAllProducts((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setAllProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  }, []);

  const archiveProduct = useCallback((id: string, archived: boolean) => {
    setAllProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, archived } : p))
    );
  }, []);

  const resetCatalog = useCallback(() => {
    setAllProducts(SEED_PRODUCTS);
    writeJson(STORAGE_KEYS.products, SEED_PRODUCTS);
  }, []);

  const signIn = useCallback((emailRaw: string, password: string) => {
    const email = emailRaw.trim().toLowerCase();
    const users = readJson<DemoUserRecord[]>(USERS_KEY, []);
    const found = users.find((u) => u.email.toLowerCase() === email);
    if (!found || found.passwordHash !== simpleHash(password)) {
      return { ok: false as const, error: "Incorrect email or password." };
    }
    const { passwordHash: _omit, ...pub } = found;
    void _omit;
    setPrincipal(pub);
    return { ok: true as const, principal: pub };
  }, []);

  const register = useCallback((name: string, emailRaw: string, password: string) => {
    const email = emailRaw.trim().toLowerCase();
    const users = readJson<DemoUserRecord[]>(USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false as const, error: "An account with this email already exists." };
    }
    const newUser: DemoUserRecord = {
      id: `usr_${Date.now().toString(36)}`,
      email,
      name: name.trim(),
      role: "customer",
      verified: true,
      createdAt: new Date().toISOString(),
      passwordHash: simpleHash(password),
    };
    writeJson(USERS_KEY, [...users, newUser]);
    const { passwordHash: _omit, ...pub } = newUser;
    void _omit;
    setPrincipal(pub);
    return { ok: true as const, principal: pub };
  }, []);

  const signInAsDemoAdmin = useCallback(() => {
    setPrincipal(SEED_ADMIN_PRINCIPAL);
    return SEED_ADMIN_PRINCIPAL;
  }, []);

  const signOut = useCallback(() => {
    setPrincipal(null);
    authClient.signOut().catch(() => {});
  }, []);

  const updateProfileName = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPrincipal((prev) => {
      if (!prev) return null;
      const updated = { ...prev, name: trimmed };
      const users = readJson<DemoUserRecord[]>(USERS_KEY, []);
      writeJson(
        USERS_KEY,
        users.map((u) => (u.id === prev.id ? { ...u, name: trimmed } : u))
      );
      return updated;
    });
  }, []);

  const addToCart = useCallback(
    (
      productId: string,
      colorName: string,
      size: SizeCode,
      qty = 1,
      monogramRaw?: string
    ): CartItem | null => {
      const prod = allProducts.find((p) => p.id === productId && !p.archived);
      if (!prod) return null;
      const colorway = prod.colorways.find((c) => c.name === colorName) ?? prod.colorways[0];
      const maxStock = colorway.stock[size] ?? 0;
      if (maxStock <= 0) return null;
      const monogram = monogramRaw?.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || undefined;

      let resultLine: CartItem | null = null;
      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (i) =>
            i.productId === productId &&
            i.colorName === colorway.name &&
            i.size === size &&
            (i.monogram ?? "") === (monogram ?? "")
        );
        if (existingIdx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(maxStock, updated[existingIdx].quantity + qty);
          resultLine = { ...updated[existingIdx], quantity: nextQty };
          updated[existingIdx] = resultLine;
          return updated;
        }
        resultLine = {
          id: `line_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          productId,
          colorName: colorway.name,
          size,
          quantity: Math.min(maxStock, qty),
          monogram,
          addedAt: new Date().toISOString(),
        };
        return [resultLine, ...prev];
      });
      return resultLine;
    },
    [allProducts]
  );

  const updateCartQuantity = useCallback(
    (lineId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((item) => item.id !== lineId));
        return;
      }
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== lineId) return item;
          const prod = allProducts.find((p) => p.id === item.productId);
          const cw = prod?.colorways.find((c) => c.name === item.colorName);
          const maxStock = cw?.stock[item.size] ?? 20;
          return { ...item, quantity: Math.min(Math.max(1, quantity), maxStock) };
        })
      );
    },
    [allProducts]
  );

  const removeFromCart = useCallback((lineId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode("");
  }, []);

  const { cartCount, cartSubtotalUsd, cartSubtotalInr } = useMemo(() => {
    let count = 0;
    let usd = 0;
    let inr = 0;
    for (const item of cart) {
      const prod = allProducts.find((p) => p.id === item.productId);
      if (!prod) continue;
      const monoUsd = item.monogram ? MONOGRAM_FEE_USD : 0;
      const monoInr = item.monogram ? MONOGRAM_FEE_INR : 0;
      count += item.quantity;
      usd += (prod.priceUsd + monoUsd) * item.quantity;
      inr += (prod.priceInr + monoInr) * item.quantity;
    }
    return { cartCount: count, cartSubtotalUsd: usd, cartSubtotalInr: inr };
  }, [cart, allProducts]);

  const totals = useMemo(
    () => calculateTotals(cartSubtotalUsd, cartSubtotalInr, promoCode),
    [cartSubtotalUsd, cartSubtotalInr, promoCode]
  );

  const applyPromoCode = useCallback(
    (raw: string) => {
      const clean = raw.trim().toUpperCase();
      if (!clean) return { ok: false as const, error: "Enter a promo code." };
      const found = findPromo(clean);
      if (!found) {
        return {
          ok: false as const,
          error: "Unknown code. Try SELAVA10, ATELIER15, or FREESHIP.",
        };
      }
      if (found.minSubtotalUsd && cartSubtotalUsd < found.minSubtotalUsd) {
        return {
          ok: false as const,
          error: `${found.code} requires a subtotal of at least $${found.minSubtotalUsd}.`,
        };
      }
      setPromoCode(found.code);
      return { ok: true as const, label: found.label };
    },
    [cartSubtotalUsd]
  );

  const clearPromoCode = useCallback(() => setPromoCode(""), []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback((productId: string, colorName: string): boolean => {
    let added = false;
    setWishlist((prev) => {
      const exists = prev.some((w) => w.productId === productId);
      if (exists) {
        added = false;
        return prev.filter((w) => w.productId !== productId);
      }
      added = true;
      return [{ productId, colorName, savedAt: new Date().toISOString() }, ...prev];
    });
    return added;
  }, []);

  const subscribeNewsletter = useCallback(
    (rawEmail: string) => {
      const email = rawEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false as const, error: "Enter a valid email address." };
      }
      if (subscribers.includes(email)) {
        return { ok: false as const, error: "Already subscribed to the Atelier Dispatch." };
      }
      setSubscribers((prev) => [email, ...prev]);
      return { ok: true as const };
    },
    [subscribers]
  );

  const placeOrder = useCallback(
    (
      address: ShippingAddress,
      options?: {
        paymentMethod?: string;
        giftNote?: string;
        serverReceipt?: ServerCheckoutReceipt;
      }
    ): Order | null => {
      if (cart.length === 0) return null;
      const lines: OrderLineSnapshot[] = [];
      let subUsd = 0;
      let subInr = 0;

      for (const item of cart) {
        const prod = allProducts.find((p) => p.id === item.productId);
        if (!prod) continue;
        const cw = prod.colorways.find((c) => c.name === item.colorName) ?? prod.colorways[0];
        const unitUsd = prod.priceUsd + (item.monogram ? MONOGRAM_FEE_USD : 0);
        const unitInr = prod.priceInr + (item.monogram ? MONOGRAM_FEE_INR : 0);
        lines.push({
          productId: prod.id,
          slug: prod.slug,
          name: prod.name,
          category: prod.category,
          colorName: cw.name,
          colorHex: cw.hex,
          size: item.size,
          quantity: item.quantity,
          monogram: item.monogram,
          unitPriceUsd: unitUsd,
          unitPriceInr: unitInr,
          image: cw.images[0],
        });
        subUsd += unitUsd * item.quantity;
        subInr += unitInr * item.quantity;
      }

      if (lines.length === 0) return null;

      const calc = calculateTotals(subUsd, subInr, promoCode);
      const srv = options?.serverReceipt;
      const now = new Date().toISOString();
      const rand = Math.floor(1000 + Math.random() * 9000);

      const order: Order = {
        id: `ord_${Date.now().toString(36)}`,
        orderNumber: srv?.orderNumber ?? `SLV-${new Date().getFullYear()}-${rand}`,
        principalId: principal?.id ?? null,
        sessionId: srv?.sessionId ?? `cs_demo_${Date.now().toString(36)}_${rand}`,
        status: "confirmed",
        currency,
        promoCode: srv?.promoCode ?? calc.promo?.code,
        discountUsd: srv?.discountUsd ?? calc.discountUsd,
        discountInr: srv?.discountInr ?? calc.discountInr,
        subtotalUsd: srv?.subtotalUsd ?? subUsd,
        subtotalInr: srv?.subtotalInr ?? subInr,
        shippingUsd: srv?.shippingUsd ?? calc.shippingUsd,
        shippingInr: srv?.shippingInr ?? calc.shippingInr,
        totalUsd: srv?.totalUsd ?? calc.totalUsd,
        totalInr: srv?.totalInr ?? calc.totalInr,
        items: lines,
        shippingAddress: address,
        giftNote: options?.giftNote?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
        paymentMethod: options?.paymentMethod ?? "Card · Server-Verified Demo Session",
        serverVerified: Boolean(srv?.serverVerified),
      };

      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setPromoCode("");
      return order;
    },
    [cart, allProducts, principal, currency, promoCode]
  );

  const advanceOrderStatus = useCallback((orderId: string) => {
    const flow: Order["status"][] = ["confirmed", "tailoring_qc", "dispatched", "delivered"];
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const idx = flow.indexOf(o.status);
        const nextStatus = flow[Math.min(idx + 1, flow.length - 1)];
        return { ...o, status: nextStatus, updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const getOrderBySessionId = useCallback(
    (sessionId: string) => orders.find((o) => o.sessionId === sessionId),
    [orders]
  );

  const getOrderById = useCallback(
    (id: string) => orders.find((o) => o.id === id),
    [orders]
  );

  const value: StoreContextValue = useMemo(
    () => ({
      hydrated,
      theme,
      toggleTheme,
      currency,
      setCurrency,
      products,
      allProductsIncludingArchived: allProducts,
      getProductBySlug,
      getProductById,
      createProduct,
      updateProduct,
      archiveProduct,
      resetCatalog,
      recentlyViewedIds,
      markViewed,
      principal,
      signIn,
      register,
      signInAsDemoAdmin,
      signOut,
      updateProfileName,
      cart,
      cartCount,
      promoCode,
      appliedPromoLabel: totals.promo?.label ?? null,
      discountUsd: totals.discountUsd,
      discountInr: totals.discountInr,
      cartSubtotalUsd,
      cartSubtotalInr,
      shippingUsd: totals.shippingUsd,
      shippingInr: totals.shippingInr,
      cartTotalUsd: totals.totalUsd,
      cartTotalInr: totals.totalInr,
      bagOpen,
      setBagOpen,
      searchOpen,
      setSearchOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      applyPromoCode,
      clearPromoCode,
      wishlist,
      isWishlisted,
      toggleWishlist,
      subscribeNewsletter,
      orders,
      placeOrder,
      advanceOrderStatus,
      getOrderBySessionId,
      getOrderById,
    }),
    [
      hydrated,
      theme,
      toggleTheme,
      currency,
      setCurrency,
      products,
      allProducts,
      getProductBySlug,
      getProductById,
      createProduct,
      updateProduct,
      archiveProduct,
      resetCatalog,
      recentlyViewedIds,
      markViewed,
      principal,
      signIn,
      register,
      signInAsDemoAdmin,
      signOut,
      updateProfileName,
      cart,
      cartCount,
      promoCode,
      totals,
      cartSubtotalUsd,
      cartSubtotalInr,
      bagOpen,
      searchOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      applyPromoCode,
      clearPromoCode,
      wishlist,
      isWishlisted,
      toggleWishlist,
      subscribeNewsletter,
      orders,
      placeOrder,
      advanceOrderStatus,
      getOrderBySessionId,
      getOrderById,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
