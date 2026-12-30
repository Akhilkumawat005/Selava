<div align="center">
  <img src="src/app/icon.svg" alt="SELAVA monogram logo" width="64" height="64" />
  <h1>SELAVA</h1>
  <p><strong>Architectural shirting storefront & full-stack e-commerce platform</strong></p>

  <p>
    <a href="https://selava-eosin.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-selava--eosin.vercel.app-111214?style=flat-square&logo=vercel" alt="Live Demo" /></a>
    <a href="https://github.com/Akhilkumawat005/Selava/actions"><img src="https://img.shields.io/github/actions/workflow/status/Akhilkumawat005/Selava/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
    <img src="https://img.shields.io/badge/Next.js-15.3+-111214?style=flat-square&logo=next.js" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-111214?style=flat-square&logo=react" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-111214?style=flat-square&logo=typescript" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-111214?style=flat-square&logo=supabase" alt="Supabase" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-111214?style=flat-square" alt="MIT License" /></a>
  </p>

  <p>
    <a href="https://selava-eosin.vercel.app">Live Storefront</a> ·
    <a href="DEPLOYMENT.md">Deployment Guide</a> ·
    <a href="SECURITY.md">Security Policy</a> ·
    <a href="https://github.com/Akhilkumawat005/Selava/issues">Report Issue</a>
  </p>
</div>

---

**SELAVA** is a full-stack e-commerce storefront and editorial brand portfolio built for an independent shirting label. It pairs condensed minimalist typography (**Archivo Variable** + **Geist**) and fixed neutral light/dark themes with a production backend built on **Supabase PostgreSQL (`app_private` schema)**, **Drizzle ORM**, **Better Auth**, **Supabase Storage**, **Resend**, **Razorpay** (India-first), and optional **Stripe** (global).

## Table of Contents

1. [Why SELAVA (Problem, Motivation & Objectives)](#why-selava)
2. [Live Status](#live-status)
3. [Screenshots & Demo](#screenshots--demo)
4. [System Architecture](#system-architecture)
5. [Application Workflow](#application-workflow)
6. [Technology Stack](#technology-stack)
7. [Prerequisites & Requirements](#prerequisites--requirements)
8. [Key Features](#key-features)
9. [Routes & API Documentation](#routes--api-documentation)
10. [Database Schema (`app_private`)](#database-schema-app_private)
11. [Integrations Summary](#integrations-summary)
12. [Environment Configuration](#environment-configuration)
13. [Local Development Setup](#local-development-setup)
14. [Deployment & CI/CD](#deployment--cicd)
15. [Scripts Reference](#scripts-reference)
16. [Testing](#testing)
17. [Performance Optimizations](#performance-optimizations)
18. [Error Handling & Recovery](#error-handling--recovery)
19. [Promo Codes, Pricing & Currency Rules](#promo-codes-pricing--currency-rules)
20. [Security & Privacy](#security--privacy)
21. [Known Limitations & Roadmap](#known-limitations--roadmap)
22. [Troubleshooting](#troubleshooting)
23. [Project Structure](#project-structure)
24. [Contributing](#contributing)
25. [License & Acknowledgements](#license--acknowledgements)
26. [Contact & Support](#contact--support)

---

## Why SELAVA

- **Problem:** Most starter e-commerce templates either stop at static mockups that trust client-side prices, or require paid credentials before anyone can even preview the storefront locally. Developers in India also hit onboarding friction when templates assume Stripe-only checkouts.
- **Motivation:** Build a portfolio-grade independent apparel storefront that runs cleanly on zero credentials for reviewers, yet switches seamlessly to a least-privilege production backend with India-first **Razorpay** support (plus optional Stripe).
- **Objectives:**
  - Keep database tables isolated inside a revoked `app_private` PostgreSQL schema while serving public catalog data safely.
  - Recompute all prices, monogram fees, promos, and shipping strictly on the server with idempotent webhook fulfillment.
  - Deliver an accessible, responsive, distraction-free editorial storefront verified with CI checks (`test`, `typecheck`, `build`).

---

## Live Status

Current capability flags served by [`GET /api/health`](https://selava-eosin.vercel.app/api/health):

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

## Screenshots & Demo

**Live Demo:** https://selava-eosin.vercel.app

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/home-hero.png" alt="SELAVA Home Hero Deck with MERIDIAN overshirt" /><br />
      <sub><strong>Home Hero Deck</strong> — Unobstructed condensed masthead, live swatches, fanned 3-card deck</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/catalog.png" alt="SELAVA All Shirts catalog listing with filters and density toggle" /><br />
      <sub><strong>Catalog Listing</strong> — Size filter, sort control, 3/4-column FLIP density switch</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/product-detail.png" alt="SELAVA Product Detail Page for Solstice Mandarin Linen" /><br />
      <sub><strong>Product Detail Page</strong> — Thumbnail rail, balanced swatches, size recommender, monogram input</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/admin-live-readiness.png" alt="SELAVA Admin Operations Studio backend readiness console" /><br />
      <sub><strong>Admin Readiness Console</strong> — Live 6-pillar health probe on Vercel production</sub>
    </td>
  </tr>
</table>

---

## System Architecture

```mermaid
flowchart LR
  Shopper["Shopper Browser"] --> Storefront["Storefront Pages (Next.js App Router)"]
  Shopper --> AccountUI["Login / Account / Orders"]
  Shopper --> CartUI["Bag Drawer & /cart Checkout"]

  AccountUI --> BetterAuth["Better Auth (/api/auth/[...all])"]
  BetterAuth --> PG[("Supabase PostgreSQL (app_private)")]

  Storefront --> ProductsAPI["GET /api/products"]
  ProductsAPI --> PG

  CartUI --> RazorpayAPI["/api/razorpay/order & /verify"]
  CartUI --> StripeAPI["/api/stripe/checkout (Optional)"]
  RazorpayAPI --> Rzp["Razorpay Gateway"]
  StripeAPI --> Stripe["Stripe Checkout"]
  Rzp --> Webhooks["HMAC Webhooks (/api/razorpay/webhooks)"]
  Stripe --> StripeWH["Stripe Webhooks (/api/stripe/webhooks)"]

  Webhooks --> Fulfill["Idempotent Fulfillment & Daily Cron"]
  StripeWH --> Fulfill
  Fulfill --> PG
  Fulfill --> Resend["Resend Email (Idempotency-Key)"]

  Admin["Admin Studio (/admin)"] --> AdminAPI["/api/admin/products & /upload"]
  AdminAPI --> PG
  AdminAPI --> Storage[("Supabase Storage (product-images)")]
```

### Dual-Mode Runtime Design
- **With no credentials set (local clone):** Storefront, portfolio, search, monogram, promo, bag, wishlist, checkout preview, and Admin Studio run seamlessly using local state and the 8-shirt seed catalog. Unconfigured live payment/upload endpoints fail closed with HTTP `503`.
- **With credentials set (production):** Each layer activates automatically once its environment variables are provided—Postgres catalog reads, Better Auth sessions, Supabase Storage uploads, Resend transactional email, and Razorpay or Stripe checkout.

---

## Application Workflow

End-to-end server-priced checkout and idempotent fulfillment lifecycle:

```mermaid
sequenceDiagram
  autonumber
  actor Shopper
  participant UI as Storefront (/cart)
  participant API as Checkout API
  participant DB as Postgres (app_private)
  participant PGW as Razorpay / Stripe
  participant WH as Webhook / Verify
  participant Mail as Resend API

  Shopper->>UI: Add shirt(s), optional monogram & promo
  UI->>API: POST /api/razorpay/order (or /api/stripe/checkout)
  API->>DB: Read canonical prices & insert checkout_intents snapshot
  API->>PGW: Create payment order/session with server-computed total
  PGW-->>UI: Return orderId / Checkout URL
  Shopper->>PGW: Complete payment
  PGW->>WH: Callback or signed webhook event
  WH->>WH: Verify HMAC signature (constant-time)
  WH->>DB: Check existing order & stripe_event_receipts (idempotency)
  WH->>DB: Reconcile amount vs checkout_intents, insert orders, clear cart
  WH->>Mail: Send confirmation email (Idempotency-Key)
  Mail-->>DB: Record confirmationEmailSentAt (or log error on job)
  UI-->>Shopper: Render receipt & printable invoice (/result)
```

---

## Technology Stack

| Layer | Choice | Version |
| --- | --- | --- |
| **Framework** | Next.js (App Router) | `^15.3.0` |
| **UI Runtime** | React / React DOM | `^19.1.0` |
| **Language** | TypeScript (`strict: true`) | `^5.8.2` |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.17` |
| **Typography** | Archivo Variable (`@fontsource-variable/archivo`, `wdth 62–125`) + Geist | Locally bundled |
| **Animation** | Motion (`motion/react`) + native Web Animations API (FLIP, ink-pour, flight) | `^12.6.3` |
| **Icons & Toasts** | Lucide React + Sonner | `^0.487.0` / `^2.0.3` |
| **Search** | Fuse.js (client-side fuzzy search) | `^7.1.0` |
| **Validation** | Zod | `^3.24.2` |
| **ORM & Driver** | Drizzle ORM + `postgres` (`prepare: false`) + Drizzle Kit | `^0.45.4` / `^3.4.5` |
| **Auth** | Better Auth (Drizzle adapter) | `^1.2.8` |
| **Storage** | `@supabase/supabase-js` (service-role uploads only) | `^2.49.1` |
| **Payments** | Razorpay REST API + HMAC-SHA256 (India) & Stripe SDK (Global) | Native / `^17.7.0` |
| **Email** | Resend SDK (`Idempotency-Key` scoped by host) | `^4.2.0` |
| **Hosting & CI** | Vercel (Hobby-compatible daily cron) + GitHub Actions | Node `22` / `24` |

---

## Prerequisites & Requirements

### Local Development
- **Node.js** `20+` (CI runs **Node 22**; verified locally on **Node 24.18**)
- **npm** `10+`
- **Git**

### Production Accounts
| Service | Plan | Required For |
| --- | --- | --- |
| **GitHub** | Free | Source hosting & GitHub Actions CI |
| **Vercel** | Free (Hobby) | Hosting, HTTPS, Environment Variables, daily cron |
| **Supabase** | Free | PostgreSQL (`app_private`) + Storage (`product-images`) |
| **Resend** | Free | Verification, reset & order emails *(custom domain required for external recipients)* |
| **Razorpay** *(India)* | Free signup | Live INR payments via UPI / Cards / NetBanking *(requires PAN / KYC)* |
| **Stripe** *(Optional, outside India)* | Free signup | Global card checkout *(currently invite-only for new Indian accounts)* |
| **Google Cloud Console** *(Optional)* | Free | Google OAuth sign-in |

---

## Key Features

### Storefront & Editorial UX
- **Two Fixed Neutral Themes:** Light (`#E4E7EA` / `#111214`) and dark (`#141516` / `#ECEDEE`) with transition-free switching and anti-flash bootstrap script.
- **Unobstructed Hero Deck (`/`):** Full-width condensed shirt masthead above a 5/7 split with cloth & fit specs, live colorway swatch pills, sliding size capsule (`M` default), auto-rotation with pause-on-hover, touch swipe, dot indicators, and fanned 3-card photo deck.
- **Craftsmanship Marquee & Ink-Pour Category Bands:** Edge-aware WAAPI ink-pour rows for **POPLIN**, **LINEN**, **OVERSHIRTS**, and **OXFORD**.
- **Catalog Listing (`/new-in`, `/[category]`, `/search`):** Flat `24px` photo tiles with hover second-photo sheet reveal, inline colorway swatch dots, quick-add glass size capsule, `3 / 4` column gliding density switch (FLIP), size filter auto-matching in-stock colorways, and sort dropdown.
- **Product Detail Page (`/[category]/[id]`):** Vertical thumbnail rail, `1 / N` counter, prev/next arrows, full-window `2×` zoom Photo Viewer, balanced swatch row, sliding size pills, **Size & Fit Recommender**, optional **cuff monogramming** (up to 3 initials), accordions, sticky mobile buy bar, **Wear It With**, and **Recently Viewed** rails.
- **Instant Fuzzy Search:** `⌘K` / `Ctrl+K` / `/` opens live Fuse.js search across name, fabric, category, and colors.
- **Brand Portfolio (`/portfolio`):** Atelier story, metrics bar, 4-step process timeline, fabric archive (`TX-01`–`TX-04`), and interactive **Lookbook Plate Lightbox**.
- **Shopping & Account:** Slide-over Bag drawer with free-shipping meter, fly-to-bag arc, rolling numeric figures, promo codes, gift notes, printable PDF invoices (`@media print`), wishlist heart burst + undo toast, **USD `$` / INR `₹`** currency toggle, newsletter signup, and **Account Hub (`/orders`)** synced to the live Better Auth session.
- **Admin Operations Studio (`/admin`):** 3-tab console with **Catalog Manager** (create/edit/archive/restore, stock matrix, low-stock alerts, live `StorefrontPreview`, Supabase photo uploader), **Orders** (filter, invoice, stage progression), and **API & Architecture** (live 6-pillar readiness probe).

### Backend & SEO
- **Server-Priced Checkout:** Client totals are never trusted; prices, monogram fees, promos, and shipping are recomputed server-side.
- **Idempotent Fulfillment:** Receipts stored in `stripe_event_receipts`; duplicate callbacks never create duplicate orders or double-send confirmation emails.
- **SEO & Accessibility:** Generated `/robots.txt`, `/sitemap.xml`, custom SVG favicon (`/icon.svg`), skip-to-content link, scroll progress hairline, focus rings, and `prefers-reduced-motion` support.

---

## Routes & API Documentation

### App Router Pages
| Route | Description |
| --- | --- |
| `/` | Home storefront (Hero Deck, marquee, New Arrivals, ink-pour bands, atelier teaser) |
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
| `/forgot-password`, `/reset-password`, `/email-verification` | Account recovery & email confirmation pages |
| `/help/[topic]` | `sizing` (with fit calculator), `shipping`, `returns`, `care`, `contact` |
| `/admin` | 3-tab Admin Operations Studio (Catalog, Orders, API & Readiness) |
| `/robots.txt`, `/sitemap.xml`, `/icon.svg` | Generated SEO metadata & app icon |

### API Route Handlers (`src/app/api/**` — 15 Endpoints)
| Method & Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Returns service status, deployment `mode`, `appOrigin`, and boolean capability flags |
| `GET /api/products` | Public | Lists non-archived catalog from Postgres (`source: "postgres"`) with seed fallback (`?category=`, `?size=`, `?q=`) |
| `POST /api/checkout` | Public | Server-priced Zod checkout calculation & snapshot generator (used when payment gateways are unconfigured) |
| `GET, POST /api/auth/[...all]` | Better Auth | Sign-up, sign-in, sign-out, session lookup, email verification, password reset & Google OAuth |
| `GET, POST, PATCH /api/user/cart` | Session (`401`) | Principal-scoped cart persistence in `app_private.cart_items` |
| `GET, POST /api/user/wishlist` | Session (`401`) | Principal-scoped wishlist toggle in `app_private.wishlist_items` |
| `POST, PATCH /api/admin/products` | Admin (`401`) | Create, edit, or archive shirts inside `app_private.products` & `product_colorways` |
| `POST /api/admin/upload` | Admin (`401`) | Authenticates first, validates JPEG/PNG/WebP magic bytes (≤ 4 MiB), and uploads via service role to `product-images` |
| `POST /api/razorpay/order` | Public | Server-priced Razorpay INR order creator (`checkout_intents` snapshot) |
| `POST /api/razorpay/verify` | Public (HMAC) | Constant-time HMAC-SHA256 verification of `order_id\|payment_id` + idempotent fulfillment |
| `POST /api/razorpay/webhooks` | Webhook HMAC | Verifies `x-razorpay-signature`; handles `payment.captured` and `order.paid` |
| `POST /api/stripe/checkout` | Public | Server-priced Stripe Checkout Session creator (`checkout_intents` snapshot) |
| `GET /api/stripe/session` | Owner / Admin | Polls fulfilled order by `?session_id=` (`202 processing` / `200 fulfilled` / `403 forbidden`) |
| `POST /api/stripe/webhooks` | Webhook HMAC | Verifies `stripe-signature`; handles `checkout.session.completed` & `async_payment_succeeded` |
| `GET /api/cron/fulfillment` | `Bearer CRON_SECRET` | Daily retry sweep for pending `fulfillment_jobs` (rejects `x-vercel-cron` alone with `401`) |

<details>
<summary><strong>Example Request & Response Payloads</strong></summary>

**`GET /api/health`**
```json
{
  "status": "ok",
  "service": "selava-storefront",
  "mode": "hybrid-local-demo",
  "capabilities": {
    "database": true,
    "auth": true,
    "googleOAuth": false,
    "storage": true,
    "razorpayCheckout": false,
    "razorpayWebhooks": false,
    "stripeCheckout": false,
    "stripeWebhooks": false,
    "resendEmail": true,
    "appOrigin": "https://selava-eosin.vercel.app",
    "mode": "hybrid-local-demo"
  },
  "catalogSeedCount": 8,
  "timestamp": "2026-12-26T10:30:00.000Z"
}
```

**`GET /api/products?category=linen&size=M`**
```json
{
  "source": "postgres",
  "count": 2,
  "items": [
    {
      "id": "sel_solstice",
      "slug": "solstice-mandarin-linen",
      "name": "Solstice Mandarin Linen",
      "category": "linen",
      "priceUsd": 118,
      "priceInr": 9800,
      "colorways": [ ... ]
    }
  ]
}
```

**`POST /api/checkout` (and same input shape for `POST /api/razorpay/order`)**
```json
// Request
{
  "currency": "INR",
  "promoCode": "SELAVA10",
  "giftNote": "Happy birthday!",
  "items": [
    {
      "productId": "sel_solstice",
      "colorName": "Raw Ecru",
      "size": "M",
      "quantity": 1,
      "monogram": "AK"
    }
  ],
  "shippingAddress": {
    "fullName": "Aarav Verma",
    "email": "aarav@example.com",
    "phone": "+919876543210",
    "line1": "14 Johari Bazar Road",
    "city": "Jaipur",
    "state": "Rajasthan",
    "postalCode": "302003",
    "country": "India"
  }
}

// Response — POST /api/checkout (200)
{
  "sessionId": "cs_srv_m5k9p2_4821",
  "orderNumber": "SLV-2026-4821",
  "serverVerified": true,
  "subtotalUsd": 130,
  "subtotalInr": 10750,
  "promoCode": "SELAVA10",
  "discountUsd": 13,
  "discountInr": 1075,
  "shippingUsd": 12,
  "shippingInr": 490,
  "totalUsd": 129,
  "totalInr": 10165,
  "createdAt": "2026-12-26T10:30:00.000Z"
}

// Response — POST /api/razorpay/order (200; 503 if keys unset)
{
  "orderId": "order_P9xAbC12345678",
  "amount": 1016500,
  "currency": "INR",
  "keyId": "rzp_test_...",
  "intentId": "ci_rzp_a1b2c3d4e5f6",
  "prefill": {
    "name": "Aarav Verma",
    "email": "aarav@example.com",
    "contact": "+919876543210"
  }
}
```

**`GET /api/stripe/session?session_id=cs_...`**
```json
// 202 while webhook is still processing
{ "status": "processing" }

// 200 once fulfilled (403 if requester is not owner or admin)
{ "status": "fulfilled", "order": { "id": "ord_...", "orderNumber": "SLV-2026-...", "status": "confirmed" } }
```

</details>

---

## Database Schema (`app_private`)

All **12 tables** live inside the isolated PostgreSQL schema **`app_private`** (`drizzle/migrations/0000_selava_app_private.sql`). Direct privileges for `PUBLIC`, `anon`, and `authenticated` are revoked so Supabase's PostgREST Data API cannot expose private tables.

```mermaid
erDiagram
  user ||--o{ session : "has"
  user ||--o{ account : "links"
  user ||--o{ cart_items : "owns"
  user ||--o{ wishlist_items : "saves"
  user ||--o{ checkout_intents : "creates"
  user ||--o{ orders : "places"

  products ||--o{ product_colorways : "variants"
  products ||--o{ cart_items : "in_bag"
  products ||--o{ wishlist_items : "saved_in"

  checkout_intents ||--o| orders : "fulfills"
  stripe_event_receipts ||--o{ fulfillment_jobs : "triggers"

  user {
    text id PK
    text email UK
    boolean email_verified
    text role
  }
  products {
    text id PK
    text slug UK
    text category
    int price_usd_cents
    int price_inr_paise
    boolean archived
  }
  product_colorways {
    text id PK
    text product_id FK
    text sku UK
    jsonb images
    jsonb stock
  }
  checkout_intents {
    text id PK
    text principal_id FK
    text stripe_session_id UK
    text status
    int total_cents
  }
  orders {
    text id PK
    text order_number UK
    text principal_id FK
    text checkout_intent_id FK
    text stripe_session_id UK
    text status
    text payment_method
  }
  fulfillment_jobs {
    text id PK
    text stripe_session_id UK
    text event_id FK
    text status
    int attempts
    text last_error
  }
```

| Group | Table | Key Purpose |
| --- | --- | --- |
| **Identity** | `user`, `session`, `account`, `verification` | Better Auth tables (`role` defaults to `'customer'`, non-assignable via sign-up) |
| **Catalog** | `products`, `product_colorways` | Durable catalog with soft `archived` flag, unique `sku`, JSONB `images` & per-size `stock` |
| **Shopping** | `cart_items`, `wishlist_items` | Principal-scoped cart lines (with optional `monogram`) and saved shirts |
| **Checkout** | `checkout_intents` | Immutable server-priced snapshot created before redirecting to payment gateway |
| **Fulfillment** | `stripe_event_receipts`, `orders`, `fulfillment_jobs` | Idempotent event receipt ledger, fulfilled orders, and retryable fulfillment queue |

Storage migration (`supabase/migrations/20261224000000_product_images_storage.sql`) creates the **`product-images`** bucket (`public: true`, `5242880` bytes limit, `image/jpeg`, `image/png`, `image/webp`) with **public `SELECT` only** and zero client write policies.

---

## Integrations Summary

| Service | Purpose | Callback / Endpoint | When Unconfigured |
| --- | --- | --- | --- |
| **Supabase PostgreSQL** | Durable catalog, auth, carts, intents, orders, jobs | PgBouncer (`6543`) / Direct (`5432`) | Falls back to 8-shirt seed catalog |
| **Supabase Storage** | Public editorial & admin-uploaded product photos | `POST /api/admin/upload` | Returns `503`; local images still work |
| **Better Auth** | Email/password auth, verification, password reset | `/api/auth/[...all]` | Live auth disabled; storefront stays usable |
| **Resend** | Order confirmation, verification & reset emails | HTTPS API (`Idempotency-Key`) | Logs error cleanly; orders remain saved |
| **Razorpay** *(India)* | UPI, GPay, PhonePe, RuPay, Cards, NetBanking | `/api/razorpay/webhooks` | Fails closed with `503` |
| **Stripe** *(Optional)* | Global card checkout sessions | `/api/stripe/webhooks` | Fails closed with `503` |
| **Google OAuth** *(Optional)* | One-click social login | `/api/auth/callback/google` | Button hidden on `/login` |
| **Vercel Cron** | Daily sweep of pending `fulfillment_jobs` | `GET /api/cron/fulfillment` | Requires `Bearer CRON_SECRET` (`401` otherwise) |

---

## Environment Configuration

Copy [`.env.example`](.env.example) to `.env.local` for local use, or add variables inside **Vercel → Project Settings → Environment Variables**. All **24** variables are listed below:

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

# 2. Create local env file (optional — runs cleanly even with empty credentials)
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local

# 3. Check environment readiness and start dev server
npm run check:env
npm run dev
```

Open **http://localhost:3000**.

To migrate and seed your connected Supabase PostgreSQL database locally (scripts auto-load `.env.local` via `scripts/db/load-env.ts`):

```bash
npm run db:migrate
npm run db:seed
```

---

## Deployment & CI/CD

Complete click-by-click instructions (including Windows PowerShell commands) live in **[`DEPLOYMENT.md`](DEPLOYMENT.md)**. Summary:

1. **Supabase:** Create project → save URLs & API keys → run `npm run db:migrate` & `npm run db:seed` → run `supabase/migrations/20261224000000_product_images_storage.sql` in SQL Editor → verify `app_private` is not exposed in Data API.
2. **Generate Secrets:**
   ```bash
   node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
   node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
   ```
3. **Resend:** Create API key; use `EMAIL_FROM="SELAVA <onboarding@resend.dev>"` for initial testing, or verify your own domain for production customers.
4. **Vercel:** Import `Akhilkumawat005/Selava`, add env vars, set `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to your exact `https://...vercel.app` URL (no trailing `/`), and deploy. `vercel.json` schedules `/api/cron/fulfillment` daily (`0 0 * * *`, Hobby-plan compatible).
5. **Admin Promotion:** Register at `/login`, confirm your email, copy your `id` from `app_private.user` in Supabase, then run:
   ```powershell
   $env:ADMIN_USER_ID="<YOUR_USER_ID>"
   npm run auth:bootstrap-admin
   ```
6. **Payments (Optional until KYC ready):** Add Razorpay (`payment.captured`, `order.paid` → `/api/razorpay/webhooks`) or Stripe (`checkout.session.completed`, `checkout.session.async_payment_succeeded` → `/api/stripe/webhooks`) keys in Vercel and redeploy.

**CI/CD Pipeline:**
- **GitHub Actions (`.github/workflows/ci.yml`):** Automatically runs `npm ci` → `npm test` → `npm run typecheck` → `npm run build` on Node 22 for every push to `main` and every pull request.
- **Vercel:** Auto-deploys preview URLs on PRs and production builds on `main`.

---

## Scripts Reference

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `npm run dev` | Start Next.js dev server |
| `build` | `npm run build` | Compile production bundle (`33` routes) |
| `start` | `npm start` | Serve compiled production build |
| `typecheck` | `npm run typecheck` | Run `tsc --noEmit` |
| `test` | `npm test` | Run static + behavioral test suites (`tests/*.test.mjs` & `tests/*.test.ts`) |
| `check:env` | `npm run check:env` | Validate `.env.local` readiness across all layers |
| `lint` | `npm run lint` | Requires ESLint initialization first (see `progress.md`) |
| `db:generate` | `npm run db:generate` | Generate Drizzle Kit migration SQL |
| `db:migrate` | `npm run db:migrate` | Apply `0000_selava_app_private.sql` |
| `db:seed` | `npm run db:seed` | Seed the 8 signature shirts (idempotent) |
| `auth:bootstrap-admin` | `npm run auth:bootstrap-admin` | Promote `ADMIN_USER_ID` to `admin` & mark verified |

---

## Testing

| Layer | Status | Coverage |
| --- | --- | --- |
| **Asset, Config & Secret Scan** (`tests/store.test.mjs`) | Automated (`5/5` passing) | Verifies every `seed-catalog.ts` image and README screenshot exists, unique SKUs & valid 6-digit hex colors, required SQL migrations/`vercel.json`/`.env.example`/`.gitignore`/CI files, and scans `src/` + `scripts/` for hardcoded secrets or local paths |
| **Behavioral Unit Suite** (`tests/logic.test.ts`) | Automated (`4/4` passing) | Tests `calculateTotals` minor-unit reconciliation across all 8 shirts × promos, `escapeHtml` / `safeHref` origin restrictions, and constant-time Razorpay HMAC verification via `tsx --test` |
| **Type Safety & Build** | Automated in CI | `tsc --noEmit` + full `next build` (`33` routes) |
| **Manual Live Verification** | Completed | Verified `/api/health`, `/api/products`, Better Auth origin enforcement (`401` same-origin / `403` foreign origin), `/api/cron/fulfillment` bearer guard (`401`), and desktop UI renders |
| **Playwright E2E / Unit API Mocks** | Planned | Not yet added (listed on [Roadmap](#known-limitations--roadmap)) |

---

## Performance Optimizations

Implemented engineering choices *(no synthetic benchmark scores claimed)*:
- **Zero external font fetches:** **Archivo Variable** and **Geist** are bundled locally via npm packages to eliminate FOIT/CLS and third-party font requests.
- **PgBouncer compatibility:** Drizzle `postgres` client uses `prepare: false` on port `6543` for serverless connection pooling.
- **GPU-composited animations:** Grid density transitions (`useFlip.ts`), ink-pour category bands, and fly-to-bag thumbnails use the native Web Animations API while respecting `prefers-reduced-motion`.
- **Instant client search:** Fuse.js runs fuzzy search in-memory with zero network round-trips per keystroke.
- **Curated local editorial images:** All 19 product images are bundled locally in `public/images/` with consistent aspect ratios.

---

## Error Handling & Recovery

- **Strict input validation (`400`):** Every checkout, verify, cart, wishlist, and admin payload is validated with **Zod** (`issues` returned on schema failures; malformed JSON returns `400` error JSON).
- **Fail-closed configuration (`503`):** Unconfigured gateways (Razorpay, Stripe, Storage upload, DB lookup) return explicit `503` JSON errors rather than silently bypassing checks.
- **Auth & origin guards (`401` / `403`):** Protected user/admin endpoints return `401` without a valid session; `/api/stripe/session` returns `403` for non-owners; Better Auth rejects foreign `Origin` headers with `403 INVALID_ORIGIN`; `/api/cron/fulfillment` rejects missing or spoofed tokens with `401`.
- **Idempotent order ledger:** `fulfillmentCheckoutSession` checks for an existing `orders` row first and uses `onConflictDoNothing` on `stripe_session_id` so duplicate webhooks safely return `{ ok: true, skipped: true }`.
- **Reconciliation & job recovery:** Missing `checkout_intents` snapshots or mismatched paid amounts (`amount_mismatch`) move `fulfillment_jobs.status` to `needs_attention` with `last_error` saved for investigation. If Resend fails temporarily, the paid order stays persisted and the error is recorded on the job. The daily cron (`/api/cron/fulfillment`) sweeps pending jobs.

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

## Security & Privacy

See **[`SECURITY.md`](SECURITY.md)** for full vulnerability reporting guidelines. Core controls:
- **Isolated `app_private` schema** with `PUBLIC`, `anon`, and `authenticated` privileges revoked.
- **Role mass-assignment protection:** Better Auth `role` field has `input: false`; admins are promoted strictly via CLI (`auth:bootstrap-admin`).
- **Validation & constant-time crypto:** Zod schema validation on API inputs; `crypto.timingSafeEqual` for Razorpay payment signatures, webhook HMACs, and `CRON_SECRET`.
- **Encryption & password hygiene:** Served over HTTPS/TLS on Vercel; Better Auth hashes passwords before storage; no raw card details ever touch SELAVA servers.
- **Origin/CSRF enforcement & security headers:** Better Auth validates `Origin` against exact `BETTER_AUTH_URL`. `next.config.mjs` applies `Content-Security-Policy` (scoped to self, Supabase Storage origin, and Razorpay/Stripe), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`.
- **Data minimization & secret hygiene:** `/api/health` exposes booleans only; `.gitignore` blocks `.env*` and `*.tsbuildinfo`; CI scans `src/` for hardcoded live keys.

---

## Known Limitations & Roadmap

### Current Limitations
- **Payments pending onboarding:** Razorpay requires PAN / KYC to activate live INR payments, so live checkout currently fails closed with `503`. Stripe is invite-only for new Indian accounts.
- **Resend sandbox sender:** `onboarding@resend.dev` can only deliver emails to the Resend account owner's email until a custom domain is verified.
- **Vercel Hobby cron limit:** Scheduled fulfillment recovery runs once daily (`0 0 * * *`); upgrading to Pro enables 5-minute sweeps.
- **Stock decrement:** Order fulfillment records immutable order snapshots and clears the buyer's cart, while per-size inventory adjustments are currently managed in Admin Studio.
- **Automated E2E tests:** Only static/asset/config/secret tests are automated; browser E2E flows are manual for now.

### Roadmap
- [ ] Activate live **Razorpay** keys and webhook endpoint once KYC completes.
- [ ] Connect a custom domain on Vercel and verify DNS records in **Resend** for customer emails.
- [ ] Add atomic per-size stock decrement inside the fulfillment transaction.
- [ ] Add **Playwright** E2E tests for browse, cart, auth, and admin workflows + Lighthouse CI budgets.
- [ ] Add optional error tracking (e.g. Sentry) and admin order-analytics charts.
- [ ] Sync cart/wishlist mutations automatically between local guest state and Postgres on sign-in.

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
├── docs/screenshots/                  # Verified UI screenshots used in this README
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

## Contributing

1. **Fork** the repository and create a feature branch: `git checkout -b feat/short-description`.
2. **Never commit secrets** (`.env.local`, API keys, database URLs, or `tsconfig.tsbuildinfo`).
3. Run the verification suite before opening a PR:
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
   *(Note: `npm run lint` requires initializing ESLint first — see `progress.md`.)*
4. Open a **Pull Request** describing what changed, why, and attach screenshots for any UI updates.

---

## License & Acknowledgements

- **License:** [MIT](LICENSE) © 2026 [Akhilesh Kumawat](https://github.com/Akhilkumawat005)
- **Design & Architecture Reference:** Storefront design language and `app_private` security/fulfillment patterns inspired by [`MarcosCamara01/ecommerce-template`](https://github.com/MarcosCamara01/ecommerce-template).
- **Photography:** Editorial shirt & atelier photography sourced from Unsplash (locally bundled inside `public/images/`).
- **Open-Source Ecosystem:** Built with Next.js, React, Tailwind CSS, Drizzle ORM, Better Auth, Motion, Fuse.js, Zod, Lucide React, Sonner, and Resend.

---

## Contact & Support

- **Maintainer:** Akhilesh Kumawat — [@Akhilkumawat005](https://github.com/Akhilkumawat005)
- **Bugs & Feature Requests:** [GitHub Issues](https://github.com/Akhilkumawat005/Selava/issues)
- **Security Vulnerabilities:** Please follow [`SECURITY.md`](SECURITY.md) rather than opening a public issue.
- **Storefront:** https://selava-eosin.vercel.app
