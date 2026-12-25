-- SELAVA Production Schema (isolated inside `app_private`, NOT exposed via PostgREST)
-- Run via `npm run db:migrate` or paste into the Supabase SQL Editor.

CREATE SCHEMA IF NOT EXISTS "app_private";

-- Identity (Better Auth tables)
CREATE TABLE IF NOT EXISTS "app_private"."user" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "email_verified" boolean DEFAULT false NOT NULL,
  "image" text,
  "role" text DEFAULT 'customer' NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "app_private"."session" (
  "id" text PRIMARY KEY NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL REFERENCES "app_private"."user"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "session_user_id_idx" ON "app_private"."session" ("user_id");

CREATE TABLE IF NOT EXISTS "app_private"."account" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL REFERENCES "app_private"."user"("id") ON DELETE CASCADE,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamptz,
  "refresh_token_expires_at" timestamptz,
  "scope" text,
  "password" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "account_provider_account_uidx"
  ON "app_private"."account" ("provider_id", "account_id");
CREATE INDEX IF NOT EXISTS "account_user_id_idx" ON "app_private"."account" ("user_id");

CREATE TABLE IF NOT EXISTS "app_private"."verification" (
  "id" text PRIMARY KEY NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now()
);

-- Durable Catalog
CREATE TABLE IF NOT EXISTS "app_private"."products" (
  "id" text PRIMARY KEY NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "short_word" text NOT NULL,
  "category" text NOT NULL,
  "price_usd_cents" integer NOT NULL CHECK ("price_usd_cents" > 0),
  "price_inr_paise" integer NOT NULL CHECK ("price_inr_paise" > 0),
  "tagline" text NOT NULL,
  "description" text NOT NULL,
  "fabric" text NOT NULL,
  "gsm" integer NOT NULL,
  "origin" text NOT NULL,
  "fit" text NOT NULL,
  "details" jsonb NOT NULL,
  "care" jsonb NOT NULL,
  "is_new" boolean DEFAULT false NOT NULL,
  "is_featured_hero" boolean DEFAULT false NOT NULL,
  "archived" boolean DEFAULT false NOT NULL,
  "stripe_product_id" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "products_category_idx" ON "app_private"."products" ("category", "archived");

CREATE TABLE IF NOT EXISTS "app_private"."product_colorways" (
  "id" text PRIMARY KEY NOT NULL,
  "product_id" text NOT NULL REFERENCES "app_private"."products"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "hex" text NOT NULL,
  "sku" text NOT NULL UNIQUE,
  "images" jsonb NOT NULL,
  "stock" jsonb NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "colorways_product_name_uidx"
  ON "app_private"."product_colorways" ("product_id", "name");
CREATE INDEX IF NOT EXISTS "colorways_product_idx" ON "app_private"."product_colorways" ("product_id");

-- Principal-Scoped Shopping
CREATE TABLE IF NOT EXISTS "app_private"."cart_items" (
  "id" text PRIMARY KEY NOT NULL,
  "principal_id" text NOT NULL REFERENCES "app_private"."user"("id") ON DELETE CASCADE,
  "product_id" text NOT NULL REFERENCES "app_private"."products"("id") ON DELETE RESTRICT,
  "color_name" text NOT NULL,
  "size" text NOT NULL,
  "quantity" integer NOT NULL CHECK ("quantity" > 0 AND "quantity" <= 100),
  "monogram" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "cart_items_principal_idx" ON "app_private"."cart_items" ("principal_id");

CREATE TABLE IF NOT EXISTS "app_private"."wishlist_items" (
  "id" text PRIMARY KEY NOT NULL,
  "principal_id" text NOT NULL REFERENCES "app_private"."user"("id") ON DELETE CASCADE,
  "product_id" text NOT NULL REFERENCES "app_private"."products"("id") ON DELETE CASCADE,
  "color_name" text NOT NULL,
  "saved_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "wishlist_principal_product_uidx"
  ON "app_private"."wishlist_items" ("principal_id", "product_id");

-- Server-Priced Checkout Intents, Event Receipts, Orders & Fulfillment Jobs
CREATE TABLE IF NOT EXISTS "app_private"."checkout_intents" (
  "id" text PRIMARY KEY NOT NULL,
  "principal_id" text REFERENCES "app_private"."user"("id") ON DELETE SET NULL,
  "stripe_session_id" text UNIQUE,
  "status" text DEFAULT 'open' NOT NULL,
  "currency" text NOT NULL,
  "promo_code" text,
  "subtotal_cents" integer NOT NULL,
  "discount_cents" integer DEFAULT 0 NOT NULL,
  "shipping_cents" integer DEFAULT 0 NOT NULL,
  "total_cents" integer NOT NULL,
  "snapshot_items" jsonb NOT NULL,
  "shipping_address" jsonb NOT NULL,
  "gift_note" text,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "checkout_intents_principal_idx"
  ON "app_private"."checkout_intents" ("principal_id", "status");

CREATE TABLE IF NOT EXISTS "app_private"."stripe_event_receipts" (
  "event_id" text PRIMARY KEY NOT NULL,
  "event_type" text NOT NULL,
  "stripe_session_id" text,
  "received_at" timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "app_private"."orders" (
  "id" text PRIMARY KEY NOT NULL,
  "order_number" text NOT NULL UNIQUE,
  "principal_id" text REFERENCES "app_private"."user"("id") ON DELETE SET NULL,
  "checkout_intent_id" text REFERENCES "app_private"."checkout_intents"("id"),
  "stripe_session_id" text NOT NULL UNIQUE,
  "status" text DEFAULT 'confirmed' NOT NULL,
  "currency" text NOT NULL,
  "promo_code" text,
  "subtotal_cents" integer NOT NULL,
  "discount_cents" integer DEFAULT 0 NOT NULL,
  "shipping_cents" integer DEFAULT 0 NOT NULL,
  "total_cents" integer NOT NULL,
  "items" jsonb NOT NULL,
  "shipping_address" jsonb NOT NULL,
  "gift_note" text,
  "payment_method" text NOT NULL,
  "confirmation_email_sent_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "orders_principal_idx" ON "app_private"."orders" ("principal_id", "created_at");

CREATE TABLE IF NOT EXISTS "app_private"."fulfillment_jobs" (
  "id" text PRIMARY KEY NOT NULL,
  "stripe_session_id" text NOT NULL UNIQUE,
  "event_id" text NOT NULL REFERENCES "app_private"."stripe_event_receipts"("event_id"),
  "status" text DEFAULT 'pending' NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "last_error" text,
  "completed_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "fulfillment_jobs_status_idx" ON "app_private"."fulfillment_jobs" ("status");

-- Harden schema: revoke direct public/anon/authenticated PostgREST access
REVOKE ALL ON SCHEMA "app_private" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA "app_private" FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA "app_private" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA "app_private" FROM authenticated;
    REVOKE ALL ON ALL TABLES IN SCHEMA "app_private" FROM authenticated;
  END IF;
END $$;
