# SELAVA — Architectural Shirting Storefront & Full-Stack E-Commerce Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-selava--eosin.vercel.app-111214?style=flat-square&logo=vercel)](https://selava-eosin.vercel.app)
[![CI](https://img.shields.io/github/actions/workflow/status/Akhilkumawat005/Selava/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Akhilkumawat005/Selava/actions)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.3+-111214?style=flat-square&logo=next.js)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-111214?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-111214?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-111214?style=flat-square&logo=supabase)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-111214?style=flat-square)](LICENSE)

**SELAVA** is a full-stack e-commerce storefront and editorial brand portfolio built for an independent shirting label. It combines minimalist condensed typography (**Archivo Variable** + **Geist**) and fixed neutral light/dark themes with a production backend powered by **Supabase PostgreSQL (`app_private` schema)**, **Drizzle ORM**, **Better Auth**, **Supabase Storage**, **Resend**, and **Razorpay** (India-first) plus optional **Stripe** (global).

- **Live Deployment:** https://selava-eosin.vercel.app
- **Repository:** https://github.com/Akhilkumawat005/Selava
- **Deployment Guide:** [`DEPLOYMENT.md`](DEPLOYMENT.md)
- **Security Policy:** [`SECURITY.md`](SECURITY.md)

---

## Table of Contents

1. [Live Status](#live-status)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Prerequisites & Requirements](#prerequisites--requirements)
5. [Features](#features)
6. [Routes & API Reference](#routes--api-reference)
7. [Database Schema (`app_private`)](#database-schema-app_private)
8. [Environment Variables Reference](#environment-variables-reference)
9. [Local Development Setup](#local-development-setup)
10. [Production Setup (Supabase, Auth, Resend, Payments, Vercel)](#production-setup)
11. [Scripts Reference](#scripts-reference)
12. [Testing & Continuous Integration](#testing--continuous-integration)
13. [Promo Codes, Pricing & Currency Rules](#promo-codes-pricing--currency-rules)
14. [Security Controls](#security-controls)
15. [Troubleshooting](#troubleshooting)
16. [Project Structure](#project-structure)
17. [License & Credits](#license--credits)

---

## Live Status

Current live capability flags verified at [`GET /api/health`](https://selava-eosin.vercel.app/api/health):

| Layer | Service | Status on Live Site |
| --- | --- | --- |
| **Database** | Supabase PostgreSQL (`app_private`) | Live (`source=postgres`, 8 seeded shirts) |
| **Authentication** | Better Auth (`/api/auth/[...all]`) | Live (email verification + password reset) |
| **Media Storage** | Supabase Storage (`product-images`) | Live (public read, service-role upload) |
| **Transactional Email** | Resend HTTP API (`Idempotency-Key`) | Live |
| **Scheduled Recovery** | Vercel Daily Cron (`0 0 * * *`) | Configured (`CRON_SECRET` protected) |
| **Payments (India)** | Razorpay (UPI / Cards / NetBanking) | Ready — fails closed (`503`) until keys are added |
| **Payments (Global)** | Stripe Checkout & Webhooks | Optional — fails closed (`503`) until keys are added |
| **Social Login** | Google OAuth | Optional — disabled by default |

---

## Architecture

```mermaid
flowchart LR
  Shopper["Shopper Browser"] --> Storefront["Storefront Pages\n(Next.js App Router)"]
  Shopper --> AccountUI["Login / Account / Orders"]
  Shopper --> CartUI["Bag Drawer & /cart Checkout"]

  AccountUI --> BetterAuth["Better Auth\n/api/auth/[...all]"]
  BetterAuth --> PG[("Supabase PostgreSQL\napp_private schema")]

  Storefront --> ProductsAPI["GET /api/products"]
  ProductsAPI --> PG

  CartUI --> RazorpayAPI["/api/razorpay/order\n/api/razorpay/verify"]
  CartUI --> StripeAPI["/api/stripe/checkout\n(Optional Global)"]
  RazorpayAPI --> Rzp["Razorpay Gateway"]
  StripeAPI --> Stripe["Stripe Checkout"]
  Rzp --> Webhooks["HMAC Webhooks\n/api/razorpay/webhooks"]
  Stripe --> StripeWH["Stripe Webhooks\n/api/stripe/webhooks"]

  Webhooks --> Fulfill["Idempotent Fulfillment\n& Daily Cron Sweep"]
  StripeWH --> Fulfill
  Fulfill --> PG
  Fulfill --> Resend["Resend Email\n(Idempotency-Key)"]

  Admin["Admin Studio (/admin)"] --> AdminAPI["/api/admin/products\n/api/admin/upload"]
  AdminAPI --> PG
  AdminAPI --> Storage[("Supabase Storage\nproduct-images")]
```

### Dual-Mode Runtime Design
- **With no credentials set (local clone):** Every storefront, portfolio, search, monogram, promo, bag, wishlist, checkout preview, and Admin Studio workflow runs seamlessly using local persistence and the 8-shirt seed catalog. Unconfigured live endpoints fail closed with `503`.
- **With credentials set (production):** Each layer activates automatically once its environment variables are present—Postgres catalog reads, Better Auth sessions, Supabase Storage uploads, Resend transactional email, and Razorpay or Stripe checkout.

---

## Tech Stack

| Layer | Choice | Version |
| --- | --- | --- |
| **Framework** | Next.js (App Router) | `^15.3.0` |
| **UI Runtime** | React / React DOM | `^19.1.0` |
| **Language** | TypeScript (`strict: true`) | `^5.8.2` |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.17` |
| **Typography** | Archivo Variable (`@fontsource-variable/archivo`, `wdth 62–125`) + Geist | Locally bundled |
| **Animation** | Motion (`motion/react`) + native Web Animations API (FLIP, ink-pour, flight) | `^12.6.3` |
| **Icons & Toasts** | Lucide React + Sonner | `^0.487.0` / `^2.0.3` |
| **Search** | Fuse.js (client-side fuzzy search across name, fabric, category, colors) | `^7.1.0` |
| **Validation** | Zod | `^3.24.2` |
| **ORM & Driver** | Drizzle ORM + `postgres` (`prepare: false` for PgBouncer) + Drizzle Kit | `^0.45.4` / `^3.4.5` |
| **Auth** | Better Auth (Drizzle adapter) | `^1.2.8` |
| **Storage** | `@supabase/supabase-js` (service-role uploads only) | `^2.49.1` |
| **Payments** | Razorpay REST API + HMAC-SHA256 (India) & Stripe SDK (Global) | Native / `^17.7.0` |
| **Email** | Resend SDK (`Idempotency-Key` scoped by host) | `^4.2.0` |
| **Hosting & CI** | Vercel (Hobby-compatible daily cron) + GitHub Actions | Node `22` / `24` |

---

## Prerequisites & Requirements

### Local Development Requirements
- **Node.js** `20+` (CI runs **Node 22**; verified locally on **Node 24.18**)
- **npm** `10+`
- **Git**

### Production Account Requirements
| Service | Plan | Required For |
| --- | --- | --- |
| **GitHub** | Free | Source hosting & GitHub Actions CI |
| **Vercel** | Free (Hobby) | Hosting, HTTPS, Environment Variables, daily cron |
| **Supabase** | Free | PostgreSQL (`app_private`) + Storage (`product-images`) |
| **Resend** | Free | Email verification, password reset & order confirmations *(own domain required to email external customers)* |
| **Razorpay** *(India)* | Free signup | Live INR payments via UPI, GPay, PhonePe, RuPay, Cards, NetBanking *(requires PAN / KYC for live payments)* |
| **Stripe** *(Optional, outside India)* | Free signup | Global card checkout *(currently invite-only for new Indian accounts)* |
| **Google Cloud Console** *(Optional)* | Free | Google OAuth sign-in |

---

## Features

### Storefront & Editorial UX
- **Two Fixed Neutral Themes:** Cool light ground (`#E4E7EA` / `#111214`) and night dark ground (`#141516` / `#ECEDEE`) with instant transition-free switching and anti-flash bootstrap script.
- **Unobstructed Hero Deck (`/`):** Full-width condensed shirt masthead above a 5/7 split with cloth & fit specs, live colorway swatch pills, sliding size capsule (`M` default), auto-rotation with pause-on-hover, touch swipe, dot indicators, and fanned 3-card photo deck.
- **Craftsmanship Marquee & Ink-Pour Category Bands:** Edge-aware WAAPI ink-pour rows for **POPLIN**, **LINEN**, **OVERSHIRTS**, and **OXFORD**.
- **Catalog Listing (`/new-in`, `/[category]`, `/search`):** Flat `24px` photo tiles with hover second-photo sheet reveal, inline colorway swatch dots on cards, quick-add glass size capsule, `3 / 4` column gliding density switch (FLIP), size filter (auto-switches displayed colorway to match available stock), and sort dropdown.
- **Product Detail Page (`/[category]/[id]`):** Vertical thumbnail rail, `1 / N` gallery counter, prev/next arrows, full-window `2×` zoom Photo Viewer, balanced colorway selector row, sliding size pills, interactive **Size & Fit Recommender** (height/weight/fit sliders), optional **cuff monogramming** (up to 3 embroidered initials), accordions, sticky mobile buy bar, **Wear It With**, and **Recently Viewed** rails.
- **Instant Fuzzy Search:** `⌘K` / `Ctrl+K` / `/` opens search instantly with live Fuse.js filtering.
- **Brand Portfolio (`/portfolio`):** Atelier story, metrics bar, 4-step process timeline, fabric archive (`TX-01`–`TX-04`), and interactive **Lookbook Plate Lightbox** with keyboard arrow navigation.
- **Shopping & Account:** Slide-over Bag drawer with free-shipping meter, fly-to-bag thumbnail arc, rolling numeric figures, promo codes, gift notes, printable PDF invoices (`@media print`), wishlist heart burst + undo toast, **USD `$` / INR `₹`** currency toggle, newsletter dispatch signup, and an **Account Hub (`/orders`)** synced directly to the live Better Auth session.
- **Admin Operations Studio (`/admin`):** 3-tab console with **Catalog Manager** (create, edit, archive/restore, size stock matrix, low-stock alerts, live `StorefrontPreview`, Supabase photo uploader), **Orders** (status filter, invoice view, stage progression), and **API & Architecture** (live 6-pillar readiness probe).

### Backend & SEO
- **Server-Priced Checkout:** Client prices are never trusted; totals, monogram fees, promo discounts, and shipping are recalculated strictly server-side from catalog records.
- **Idempotent Fulfillment:** Webhook receipts stored in `stripe_event_receipts`; duplicate callbacks never create duplicate orders or double-send confirmation emails.
- **SEO & Accessibility:** Dynamic `/robots.txt`, `/sitemap.xml`, custom SVG monogram favicon (`/icon.svg`), keyboard skip-to-content link, scroll progress hairline, focus rings, and full `prefers-reduced-motion` support.

---

## Routes & API Reference

### App Router Pages
| Route | Description |
| --- | --- |
| `/` | Home storefront with Hero Deck, marquee ribbon, New Arrivals, ink-pour bands, atelier teaser |
| `/new-in` | Full catalog with FLIP density toggle, size filter, sort, recently viewed |
| `/poplin`, `/linen`, `/overshirts`, `/oxford` | Category-filtered listings |
| `/[category]/[id]` | Product detail page (`?variant=` deep-link supported) |
| `/search` | Full search results page (`?q=`) |
| `/portfolio` | Brand lookbook, fabric archive, process timeline, plate lightbox |
| `/wishlist` | Saved shirts grid |
| `/cart` | Shopping bag, promo code, gift note, and Razorpay / Stripe / demo checkout |
| `/result` | Order receipt & printable PDF invoice (polls `GET /api/stripe/session` after redirect) |
| `/orders` | Account Hub (live session profile, stats, order history, saved shirts preview) |
| `/login` | Sign in / Create account (Better Auth + optional Google OAuth) |
| `/forgot-password`, `/reset-password`, `/email-verification` | Account recovery & email confirmation landing pages |
| `/help/[topic]` | `sizing` (with fit calculator), `shipping`, `returns`, `care`, `contact` |
| `/admin` | 3-tab Admin Operations Studio (Catalog, Orders, API & Readiness) |
| `/robots.txt`, `/sitemap.xml`, `/icon.svg` | Generated SEO metadata & app icon |

### API Route Handlers (`src/app/api/**`)
| Method & Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Returns service status, deployment `mode`, `appOrigin`, and boolean capability flags (zero secrets leaked) |
| `GET /api/products` | Public | Lists non-archived catalog from Postgres (`source: "postgres"`) with seed fallback; supports `?category=`, `?size=`, `?q=` |
| `POST /api/checkout` | Public | Server-priced Zod checkout calculation & snapshot generator (used when payment gateways aren't configured yet) |
| `GET, POST /api/auth/[...all]` | Better Auth | Handles sign-up, sign-in, sign-out, session lookup, email verification, password reset & Google OAuth |
| `GET, POST, PATCH /api/user/cart` | Session (`401`) | Principal-scoped cart persistence in `app_private.cart_items` |
| `GET, POST /api/user/wishlist` | Session (`401`) | Principal-scoped wishlist toggle in `app_private.wishlist_items` |
| `POST, PATCH /api/admin/products` | Admin (`401`) | Create, edit, or archive shirts inside `app_private.products` & `product_colorways` |
| `POST /api/admin/upload` | Admin (`401`) | Validates JPEG/PNG/WebP (≤ 5 MiB) and uploads via service role to Supabase Storage `product-images` |
| `POST /api/razorpay/order` | Public | Server-priced Razorpay INR order creator (`checkout_intents` snapshot) |
| `POST /api/razorpay/verify` | Public (HMAC) | Constant-time HMAC-SHA256 verification of `order_id\|payment_id` + idempotent order fulfillment |
| `POST /api/razorpay/webhooks` | Webhook HMAC | Verifies `x-razorpay-signature`; handles `payment.captured` and `order.paid` |
| `POST /api/stripe/checkout` | Public | Server-priced Stripe Checkout Session creator (`checkout_intents` snapshot) |
| `GET /api/stripe/session` | Owner / Admin | Looks up fulfilled order by `?session_id=` (`202 processing` / `200 fulfilled` / `403 forbidden`) |
| `POST /api/stripe/webhooks` | Webhook HMAC | Verifies `stripe-signature`; handles `checkout.session.completed` & `async_payment_succeeded` |
| `GET /api/cron/fulfillment` | `Bearer CRON_SECRET` | Daily retry sweep for pending `fulfillment_jobs` (rejects `x-vercel-cron` alone with `401`) |

---

## Database Schema (`app_private`)

All tables live inside the isolated PostgreSQL schema **`app_private`** (`drizzle/migrations/0000_selava_app_private.sql`). Direct access from `PUBLIC`, `anon`, and `authenticated` roles is revoked so Supabase's PostgREST Data API cannot expose private tables.

| Group | Table | Key Purpose |
| --- | --- | --- |
| **Identity** | `user`, `session`, `account`, `verification` | Better Auth tables (`role` defaults to `'customer'`, non-assignable via sign-up) |
| **Catalog** | `products`, `product_colorways` | Durable catalog with soft `archived` flag, unique `sku`, JSONB `images` & per-size `stock` |
| **Shopping** | `cart_items`, `wishlist_items` | Principal-scoped cart lines (with optional `monogram`) and saved shirts |
| **Checkout** | `checkout_intents` | Immutable server-priced order snapshot created before redirecting to payment gateway |
| **Fulfillment** | `stripe_event_receipts`, `orders`, `fulfillment_jobs` | Idempotent event receipt ledger, fulfilled orders, and retryable fulfillment queue |

Storage migration (`supabase/migrations/20261224000000_product_images_storage.sql`) creates the **`product-images`** bucket (`public: true`, `5242880` bytes limit, `image/jpeg`, `image/png`, `image/webp`) with **public `SELECT` only** and zero client write policies.

---

## Environment Variables Reference

Copy [`.env.example`](.env.example) to `.env.local` for local use, or add variables inside **Vercel → Project Settings → Environment Variables**.

| Variable | Required | Type on Vercel | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | **Config** | Canonical origin, no trailing slash (e.g. `https://selava-eosin.vercel.app`) |
| `BETTER_AUTH_URL` | Yes | Secret | Must match `NEXT_PUBLIC_APP_URL` **exactly** |
| `DATABASE_URL` | Yes | Secret | Supabase **Transaction Pooler** URI (port `6543`) |
| `MIGRATION_DATABASE_URL` | Yes | Secret | Supabase **Direct / Session Pooler** URI (port `5432`) for CLI scripts |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | **Config** | Supabase Project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | **Config** | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Secret | Server-only service key for `product-images` uploads |
| `BETTER_AUTH_SECRET` | Yes | Secret | Random 32-byte base64 session signing secret |
| `ADMIN_USER_ID` | CLI only | Local only | User ID passed to `npm run auth:bootstrap-admin` |
| `RESEND_API_KEY` | Yes | Secret | Resend API key (`re_...`) |
| `EMAIL_FROM` | Yes | Config / Secret | `"SELAVA <onboarding@resend.dev>"` for testing, or your verified domain later |
| `EMAIL_CONTACT_TO` | Recommended | Config / Secret | Merchant notification inbox (use your Resend signup email in sandbox mode) |
| `CRON_SECRET` | Yes | Secret | Random 32-byte hex bearer token protecting `/api/cron/fulfillment` |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | India Payments | **Config** | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `RAZORPAY_KEY_ID` | India Payments | Secret | Razorpay Key ID (server-side) |
| `RAZORPAY_KEY_SECRET` | India Payments | Secret | Razorpay Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | India Payments | Secret | Secret matching your Razorpay webhook endpoint |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional | **Config** | Stripe publishable key (`pk_test_...` / `pk_live_...`) |
| `STRIPE_SECRET_KEY` | Optional | Secret | Stripe secret key (`sk_test_...` / `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | Optional | Secret | Stripe webhook signing secret (`whsec_...`) |
| `GOOGLE_AUTH_ENABLED` | Optional | Config | Must match `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` (`true` / `false`) |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Optional | **Config** | Enables Google sign-in button on `/login` |
| `GOOGLE_CLIENT_ID` | Optional | Secret | Google Cloud OAuth Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | Secret | Google Cloud OAuth Web Client Secret |

---

## Local Development Setup

```bash
# 1. Clone and install
git clone https://github.com/Akhilkumawat005/Selava.git
cd Selava
npm install

# 2. Create local env file (optional — runs cleanly in local mode even when empty)
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local

# 3. Verify environment readiness and start dev server
npm run check:env
npm run dev
```

Open **http://localhost:3000**.

To seed your connected Supabase database locally (all scripts auto-load `.env.local` via `scripts/db/load-env.ts`):

```bash
npm run db:migrate
npm run db:seed
```

---

## Production Setup

Complete click-by-click instructions (including Windows PowerShell commands) are in **[`DEPLOYMENT.md`](DEPLOYMENT.md)**. Summary:

1. **Supabase:** Create project → save URLs & API keys → run `npm run db:migrate` & `npm run db:seed` → run `supabase/migrations/20261224000000_product_images_storage.sql` in SQL Editor → verify `app_private` is not exposed in Data API.
2. **Secrets:** Generate `BETTER_AUTH_SECRET` and `CRON_SECRET`:
   ```bash
   node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
   node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
   ```
3. **Resend:** Create API key; use `EMAIL_FROM="SELAVA <onboarding@resend.dev>"` for initial testing, or verify your domain for production customers.
4. **Vercel:** Import `Akhilkumawat005/Selava`, add env vars, set `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to your exact `https://...vercel.app` URL (no trailing `/`), and deploy. `vercel.json` runs `/api/cron/fulfillment` daily (`0 0 * * *`, Hobby-plan compatible).
5. **Admin Promotion:** Register at `/login`, confirm your email, copy your `id` from `app_private.user` in Supabase, then run:
   ```powershell
   $env:ADMIN_USER_ID="<YOUR_USER_ID>"
   npm run auth:bootstrap-admin
   ```
6. **Payments (Optional until KYC ready):** Add Razorpay (`payment.captured`, `order.paid` webhook → `/api/razorpay/webhooks`) or Stripe (`checkout.session.completed`, `checkout.session.async_payment_succeeded` → `/api/stripe/webhooks`) keys in Vercel and redeploy.

---

## Scripts Reference

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `npm run dev` | Start Next.js dev server |
| `build` | `npm run build` | Compile production bundle (`33` routes) |
| `start` | `npm start` | Serve compiled production build |
| `typecheck` | `npm run typecheck` | Run `tsc --noEmit` |
| `test` | `npm test` | Run Node.js test suite (`tests/*.test.mjs`) |
| `check:env` | `npm run check:env` | Validate `.env.local` readiness across all layers |
| `lint` | `npm run lint` | Run `next lint` |
| `db:generate` | `npm run db:generate` | Generate Drizzle Kit migration SQL |
| `db:migrate` | `npm run db:migrate` | Apply `0000_selava_app_private.sql` |
| `db:seed` | `npm run db:seed` | Seed the 8 signature shirts (idempotent) |
| `auth:bootstrap-admin` | `npm run auth:bootstrap-admin` | Promote `ADMIN_USER_ID` to `admin` & mark verified |

---

## Testing & Continuous Integration

Local automated suite (`tests/store.test.mjs` via built-in `node:test`):
- Verifies every `/images/*` asset referenced in `seed-catalog.ts` exists on disk and exceeds 10 KB.
- Verifies unique SKUs and valid 6-digit hex color codes across all colorways.
- Verifies SQL migrations, `vercel.json` cron path, `.env.example`, `.gitignore` (`*.tsbuildinfo`, `.env.local`), `README.md`, `LICENSE`, `SECURITY.md`, and CI workflow exist.
- Scans all files inside `src/` to confirm no live Stripe (`sk_live_`), webhook (`whsec_`), or Resend (`re_`) secrets are hardcoded.

GitHub Actions (`.github/workflows/ci.yml`) runs **`npm ci` → `npm test` → `npm run typecheck` → `npm run build`** automatically on every push to `main` and every pull request.

---

## Promo Codes, Pricing & Currency Rules

| Rule | Value |
| --- | --- |
| **Supported Currencies** | `USD ($)` and `INR (₹)` — toggleable in the footer |
| **Free Express Shipping** | Orders `≥ $150` or `≥ ₹12,000` (or code `FREESHIP`) |
| **Flat Shipping Fee** | `$12` / `₹490` |
| **Cuff Monogram Fee** | `+$12` / `+₹950` per shirt (up to 3 uppercase letters) |
| **`SELAVA10`** | 10% off order subtotal |
| **`ATELIER15`** | 15% off orders with subtotal `≥ $180` |
| **`FREESHIP`** | Waives shipping fee |

---

## Security Controls

- **Isolated `app_private` schema** with `PUBLIC` / `anon` / `authenticated` privileges revoked.
- **Role mass-assignment protection:** Better Auth `role` field has `input: false`; admins are promoted strictly via CLI (`auth:bootstrap-admin`) by user ID.
- **Origin/CSRF enforcement:** Better Auth validates `Origin` against exact `BETTER_AUTH_URL` (`403 INVALID_ORIGIN` on foreign origins).
- **HTTP security headers** on every route via `next.config.mjs`: `Content-Security-Policy` (scoped to self, Supabase Storage origin, and Razorpay/Stripe), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`.
- **Constant-time HMAC verification** (`crypto.timingSafeEqual`) for Razorpay payments, Razorpay webhooks, and `CRON_SECRET`.
- **Fail-closed unconfigured endpoints:** Missing secrets return `503` instead of silently bypassing auth or payment checks.

---

## Troubleshooting

| Issue | Cause & Fix |
| --- | --- |
| **`Invalid origin` on `/login`** | `NEXT_PUBLIC_APP_URL` / `BETTER_AUTH_URL` don't match your live URL. Update both (no trailing `/`) in Vercel and **Redeploy**. |
| **Vercel Hobby cron error (`*/5 * * * *`)** | Hobby accounts allow daily crons only. `vercel.json` is already set to `0 0 * * *`. |
| **Vercel warns about `NEXT_PUBLIC_APP_URL` prefix** | Expected for public URLs — set `NEXT_PUBLIC_*` vars to **`Config`** (not Secret). Delete & re-add if Vercel locked the toggle. |
| **Stripe unavailable in India** | Use **Razorpay** (`NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`). Stripe remains optional. |
| **`db:migrate` fails with missing env** | Ensure `.env.local` exists in repo root with `DATABASE_URL` / `MIGRATION_DATABASE_URL` (avoid `@`, `#`, `?`, `/` in DB password or URL-encode them). |
| **Resend emails only arrive at your own email** | Expected when using `onboarding@resend.dev`. Verify a custom domain in Resend to send to external customers. |
| **`401 Unauthorized` on `/api/cron/fulfillment`** | Ensure `CRON_SECRET` is configured in Vercel. `x-vercel-cron: 1` alone is intentionally rejected. |

---

## Project Structure

```text
├── .github/workflows/ci.yml           # GitHub Actions CI (test, typecheck, build)
├── drizzle/migrations/                # 0000_selava_app_private.sql
├── public/images/                     # 19 curated, locally hosted editorial images
├── scripts/
│   ├── check-env.mjs                  # .env.local & readiness checker
│   └── db/                            # load-env.ts, migrate.ts, seed.ts, bootstrap-admin.ts
├── src/
│   ├── app/
│   │   ├── api/                       # 15 route handlers (health, products, auth, admin, user, razorpay, stripe, cron)
│   │   ├── [category]/[id]/           # Dynamic category & product detail pages
│   │   ├── admin/                     # 3-tab Catalog, Orders & Backend Readiness console
│   │   ├── cart/, result/, orders/, wishlist/
│   │   ├── login/, forgot-password/, reset-password/, email-verification/
│   │   ├── portfolio/, help/[topic]/, search/, new-in/
│   │   └── icon.svg, robots.ts, sitemap.ts, not-found.tsx
│   ├── components/                    # HeroDeck, SectionBands, MarqueeStrip, PieceTile, ProductView, PhotoViewer, SizeRecommender, BagDrawer, SearchDialog, Navbar, Footer, UI primitives
│   ├── constants/store.ts             # Brand copy, categories, sizing chart, promo & shipping rules
│   ├── context/StoreContext.tsx       # Client state synced with Better Auth session
│   ├── hooks/useFlip.ts               # WAAPI FLIP gliding grid transitions
│   ├── lib/                           # env, db, auth, identity, storage, razorpay, stripe, email, fulfillment, motion, fly-to-bag, repositories
│   ├── styles/globals.css             # Design tokens, condensed typography, marquee & print styles
│   └── types/store.ts                 # Shared TypeScript interfaces
├── supabase/migrations/               # 20261224000000_product_images_storage.sql
├── tests/store.test.mjs               # Automated asset, SKU, config & secret-scan tests
├── .env.example                       # Complete environment variable template
├── .gitignore                         # Ignores .env*, .next, node_modules, *.tsbuildinfo
├── DEPLOYMENT.md                      # Step-by-step deployment guide
├── LICENSE                            # MIT License
├── SECURITY.md                        # Security architecture & reporting policy
├── drizzle.config.ts                  # Drizzle Kit config scoped to app_private
├── next.config.mjs                    # Security headers (CSP/XFO/nosniff) & Supabase remotePatterns
└── vercel.json                        # Daily fulfillment cron (Hobby-compatible)
```

---

## License & Credits

- **License:** [MIT](LICENSE) © 2026 [Akhilesh Kumawat](https://github.com/Akhilkumawat005)
- **Design & Architecture Reference:** Storefront design language and `app_private` security/fulfillment patterns inspired by [`MarcosCamara01/ecommerce-template`](https://github.com/MarcosCamara01/ecommerce-template).
- **Photography:** Editorial shirt & atelier photography sourced from Unsplash (locally bundled inside `public/images/`).
