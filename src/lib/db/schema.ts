import {
  pgSchema,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { OrderLineSnapshot, ShippingAddress, SizeCode } from "@/types/store";

/**
 * Isolated PostgreSQL schema (`app_private`) — never exposed via Supabase
 * PostgREST Data API (`schemas = []`), matching the MarcosCamara01 reference
 * least-privilege architecture.
 */
export const appPrivate = pgSchema("app_private");

/* -------------------------------------------------------------------------- */
/* Identity (Better Auth tables inside app_private)                           */
/* -------------------------------------------------------------------------- */
export const user = appPrivate.table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("customer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = appPrivate.table(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)]
);

export const account = appPrivate.table(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("account_provider_account_uidx").on(t.providerId, t.accountId),
    index("account_user_id_idx").on(t.userId),
  ]
);

export const verification = appPrivate.table("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/* -------------------------------------------------------------------------- */
/* Durable Catalog (Archiving preserves historical checkout/order integrity)  */
/* -------------------------------------------------------------------------- */
export const products = appPrivate.table(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortWord: text("short_word").notNull(),
    category: text("category").notNull(),
    priceUsdCents: integer("price_usd_cents").notNull(),
    priceInrPaise: integer("price_inr_paise").notNull(),
    tagline: text("tagline").notNull(),
    description: text("description").notNull(),
    fabric: text("fabric").notNull(),
    gsm: integer("gsm").notNull(),
    origin: text("origin").notNull(),
    fit: text("fit").notNull(),
    details: jsonb("details").$type<string[]>().notNull(),
    care: jsonb("care").$type<string[]>().notNull(),
    isNew: boolean("is_new").notNull().default(false),
    isFeaturedHero: boolean("is_featured_hero").notNull().default(false),
    archived: boolean("archived").notNull().default(false),
    stripeProductId: text("stripe_product_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.category, t.archived)]
);

export const productColorways = appPrivate.table(
  "product_colorways",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    hex: text("hex").notNull(),
    sku: text("sku").notNull().unique(),
    images: jsonb("images").$type<string[]>().notNull(),
    stock: jsonb("stock").$type<Record<SizeCode, number>>().notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("colorways_product_name_uidx").on(t.productId, t.name),
    index("colorways_product_idx").on(t.productId),
  ]
);

/* -------------------------------------------------------------------------- */
/* Principal-Scoped Shopping (Cart & Wishlist)                                */
/* -------------------------------------------------------------------------- */
export const cartItems = appPrivate.table(
  "cart_items",
  {
    id: text("id").primaryKey(),
    principalId: text("principal_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    colorName: text("color_name").notNull(),
    size: text("size").notNull(),
    quantity: integer("quantity").notNull(),
    monogram: text("monogram"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("cart_items_principal_idx").on(t.principalId)]
);

export const wishlistItems = appPrivate.table(
  "wishlist_items",
  {
    id: text("id").primaryKey(),
    principalId: text("principal_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorName: text("color_name").notNull(),
    savedAt: timestamp("saved_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("wishlist_principal_product_uidx").on(t.principalId, t.productId),
    index("wishlist_principal_idx").on(t.principalId),
  ]
);

/* -------------------------------------------------------------------------- */
/* Server-Priced Checkout Intents, Event Receipts & Durable Fulfillment       */
/* -------------------------------------------------------------------------- */
export const checkoutIntents = appPrivate.table(
  "checkout_intents",
  {
    id: text("id").primaryKey(),
    principalId: text("principal_id").references(() => user.id, { onDelete: "set null" }),
    stripeSessionId: text("stripe_session_id").unique(),
    status: text("status").notNull().default("open"), // open | paid | expired | retired
    currency: text("currency").notNull(),
    promoCode: text("promo_code"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    shippingCents: integer("shipping_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    snapshotItems: jsonb("snapshot_items").$type<OrderLineSnapshot[]>().notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    giftNote: text("gift_note"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("checkout_intents_principal_idx").on(t.principalId, t.status)]
);

export const stripeEventReceipts = appPrivate.table("stripe_event_receipts", {
  eventId: text("event_id").primaryKey(), // Stripe event idempotency key
  eventType: text("event_type").notNull(),
  stripeSessionId: text("stripe_session_id"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = appPrivate.table(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    principalId: text("principal_id").references(() => user.id, { onDelete: "set null" }),
    checkoutIntentId: text("checkout_intent_id").references(() => checkoutIntents.id),
    stripeSessionId: text("stripe_session_id").notNull().unique(),
    status: text("status").notNull().default("confirmed"),
    currency: text("currency").notNull(),
    promoCode: text("promo_code"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    shippingCents: integer("shipping_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    items: jsonb("items").$type<OrderLineSnapshot[]>().notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    giftNote: text("gift_note"),
    paymentMethod: text("payment_method").notNull(),
    confirmationEmailSentAt: timestamp("confirmation_email_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("orders_principal_idx").on(t.principalId, t.createdAt)]
);

export const fulfillmentJobs = appPrivate.table(
  "fulfillment_jobs",
  {
    id: text("id").primaryKey(),
    stripeSessionId: text("stripe_session_id").notNull().unique(),
    eventId: text("event_id")
      .notNull()
      .references(() => stripeEventReceipts.eventId),
    status: text("status").notNull().default("pending"), // pending | completed | needs_attention
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("fulfillment_jobs_status_idx").on(t.status)]
);

export const authSchema = {
  user,
  session,
  account,
  verification,
};
