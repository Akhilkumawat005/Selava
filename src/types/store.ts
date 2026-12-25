export type CategorySlug = "poplin" | "linen" | "overshirts" | "oxford";

export type SizeCode = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type CurrencyCode = "USD" | "INR";

export interface ProductColorway {
  name: string;
  hex: string;
  stock: Record<SizeCode, number>;
  images: string[];
  sku: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortWord: string;
  category: CategorySlug;
  priceUsd: number;
  priceInr: number;
  tagline: string;
  description: string;
  fabric: string;
  gsm: number;
  origin: string;
  fit: string;
  details: string[];
  care: string[];
  isNew: boolean;
  isFeaturedHero: boolean;
  archived?: boolean;
  createdAt: string;
  colorways: ProductColorway[];
}

export interface Principal {
  id: string;
  email: string;
  name: string;
  role: "customer" | "admin";
  verified: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  colorName: string;
  size: SizeCode;
  quantity: number;
  monogram?: string; // Up to 3 embroidered initials
  addedAt: string;
}

export interface WishlistItem {
  productId: string;
  colorName: string;
  savedAt: string;
}

export interface PromoCodeDef {
  code: string;
  label: string;
  discountPercent?: number;
  freeShipping?: boolean;
  minSubtotalUsd?: number;
}

export type OrderStatus =
  | "confirmed"
  | "tailoring_qc"
  | "dispatched"
  | "delivered";

export interface OrderLineSnapshot {
  productId: string;
  slug: string;
  name: string;
  category: CategorySlug;
  colorName: string;
  colorHex: string;
  size: SizeCode;
  quantity: number;
  monogram?: string;
  unitPriceUsd: number;
  unitPriceInr: number;
  image: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  principalId: string | null;
  sessionId: string;
  status: OrderStatus;
  currency: CurrencyCode;
  promoCode?: string;
  discountUsd: number;
  discountInr: number;
  subtotalUsd: number;
  subtotalInr: number;
  shippingUsd: number;
  shippingInr: number;
  totalUsd: number;
  totalInr: number;
  items: OrderLineSnapshot[];
  shippingAddress: ShippingAddress;
  giftNote?: string;
  createdAt: string;
  updatedAt: string;
  paymentMethod: string;
  serverVerified?: boolean;
}

export interface CategoryMeta {
  slug: CategorySlug;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
}
