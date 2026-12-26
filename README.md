# SELAVA — Architectural Shirting Storefront & Portfolio

[![Live Demo](https://img.shields.io/badge/Live%20Demo-selava--eosin.vercel.app-111214?style=flat-square&logo=vercel)](https://selava-eosin.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-111214?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-111214?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-111214?style=flat-square&logo=supabase)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-111214?style=flat-square)](LICENSE)

**SELAVA** is a full-stack e-commerce storefront and editorial brand portfolio for an independent shirting label—built around crisp condensed display typography (**Archivo Variable** + **Geist**), fixed neutral light/dark themes, and a modular production backend on **Supabase PostgreSQL (`app_private`)**, **Better Auth**, **Supabase Storage**, **Resend**, and **Razorpay / Stripe**.

**Live Site:** https://selava-eosin.vercel.app

---

## Architecture

```mermaid
flowchart LR
  Shopper["Shopper Browser"] --> Storefront["Storefront (App Router)"]
  Shopper --> AuthUI["Account & Auth UI"]
  Shopper --> Checkout["Cart & Checkout"]

  AuthUI --> BetterAuth["Better Auth (/api/auth)"]
  BetterAuth --> PG[("Supabase Postgres\n(app_private schema)")]

  Storefront --> ProductsAPI["GET /api/products"]
  ProductsAPI --> PG

  Checkout --> Razorpay["Razorpay (India: UPI/Card)\n+ Optional Stripe"]
  Razorpay --> Webhooks["HMAC Webhooks\n& /api/razorpay/verify"]
  Webhooks --> Fulfill["Idempotent Fulfillment\n+ Daily Cron Sweep"]
  Fulfill --> PG
  Fulfill --> Resend["Resend Email\n(Idempotency-Key)"]

  Admin["Admin Studio (/admin)"] --> AdminAPI["/api/admin/products\n+ /api/admin/upload"]
  AdminAPI --> PG
  AdminAPI --> Storage[("Supabase Storage\n(product-images)")]
```

---

## Key Features

### Editorial Storefront & Portfolio
- **Fixed Neutral Light & Dark Themes:** Instant theme swap with `#E4E7EA` / `#141516` grounds and locally bundled **Archivo Variable (`wdth 62`)** + **Geist** typography.
- **Unobstructed Hero Deck:** Full-width condensed shirt masthead (`SOLSTICE`, `MERIDIAN`, `MONOLITH`, `VERGE`, `KINETIC`), live colorway swatch pills, sliding size capsule, and fanned 3-card photo deck.
- **Signature Interactions:** Edge-aware ink-pour category bands (`POPLIN`, `LINEN`, `OVERSHIRTS`, `OXFORD`), hover second-photo sheet reveal with quick-add size capsule, FLIP gliding grid re-arrangement (`3 / 4` columns + size filter), fly-to-bag photo arc, wishlist burst animation, and `⌘K` / `/` fuzzy search powered by **Fuse.js**.
- **Product Detail Page:** Vertical thumbnail rail, `1 / 2` counter, prev/next arrows, full-window `2×` zoom Photo Viewer, balanced colorway swatch row, interactive **Size & Fit Recommender**, optional **cuff monogramming** (up to 3 initials), mobile sticky buy bar, and **Recently Viewed** rails.
- **Brand Portfolio (`/portfolio`):** Atelier story, construction metrics, process timeline, fabric archive (`TX-01`–`TX-04`), and interactive **Lookbook Plate Lightbox**.

### Full-Stack Production Backend
- **Database (`app_private` schema):** Drizzle ORM over Supabase PostgreSQL with PostgREST access revoked from `app_private` (`products`, `product_colorways`, `user`, `session`, `account`, `verification`, `cart_items`, `wishlist_items`, `checkout_intents`, `stripe_event_receipts`, `orders`, `fulfillment_jobs`).
- **Authentication:** Better Auth (`/api/auth/[...all]`) with email verification (`/email-verification`), password recovery (`/forgot-password`, `/reset-password`), rate limiting, non-assignable `role` field, and optional Google OAuth.
- **Storage:** Public read-only `product-images` bucket (5 MiB, JPEG/PNG/WebP) with server-only service-role uploads (`/api/admin/upload`).
- **Payments (India-First + Global):**
  - **Razorpay** (`/api/razorpay/order`, `/api/razorpay/verify`, `/api/razorpay/webhooks`) for **UPI, Google Pay, PhonePe, RuPay, Cards, and NetBanking** with constant-time HMAC-SHA256 verification.
  - **Stripe** (`/api/stripe/checkout`, `/api/stripe/webhooks`, `/api/stripe/session`) ready for non-India / global accounts.
  - Graceful fallback mode when payment keys are omitted so deployments stay testable before gateway KYC.
- **Transactional Email:** Resend HTTP API with host-scoped `Idempotency-Key` headers for email verification, password resets, order confirmations, and merchant notifications.
- **Admin Operations Studio (`/admin`):** 3-tab console (**Catalog Manager** with create/edit/archive/stock matrix & live card preview, **Orders** fulfillment tracker, and **API & Architecture** live 6-pillar readiness probe).
- **Security Hardening:** Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `CRON_SECRET`-authenticated daily cron (`/api/cron/fulfillment`), and fail-closed `503` unconfigured endpoints.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling & Motion | Tailwind CSS v3, Motion, Archivo Variable, Geist |
| Search & Validation | Fuse.js, Zod, Sonner |
| Database & ORM | Supabase PostgreSQL (`app_private`), Drizzle ORM |
| Authentication | Better Auth (Email Verification, Password Reset, Optional Google OAuth) |
| Storage | Supabase Storage (`product-images`) |
| Payments | Razorpay (India: UPI/Cards/NetBanking) & Stripe (Optional Global) |
| Email | Resend (Idempotent transactional mail) |
| Hosting & CI | Vercel (Hobby-compatible daily cron), GitHub Actions |

---

## Local Development

### Prerequisites
- Node.js 20+ (tested on Node 24)
- npm 10+

### Quick Start

```bash
git clone https://github.com/Akhilkumawat005/Selava.git
cd Selava
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**.

*(With `.env.local` empty, the storefront runs seamlessly with local demo persistence and seed catalog data. To connect Supabase, Better Auth, Resend, and Razorpay, follow [`DEPLOYMENT.md`](DEPLOYMENT.md).)*

### Database & Utility Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` / `npm start` | Build and serve production bundle |
| `npm test` | Run automated catalog, config & secret-hygiene tests (`node --test`) |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run check:env` | Check `.env.local` readiness across all backend layers |
| `npm run db:migrate` | Apply `drizzle/migrations/0000_selava_app_private.sql` |
| `npm run db:seed` | Seed the 8 signature SELAVA shirts into Postgres |
| `npm run auth:bootstrap-admin` | Promote `ADMIN_USER_ID` to `admin` role |

---

## Project Structure

```text
├── .github/workflows/ci.yml      # GitHub Actions (tests, typecheck, build)
├── drizzle/migrations/           # Reviewed PostgreSQL DDL (`app_private`)
├── public/images/                # Locally hosted, unbranded editorial imagery
├── scripts/
│   ├── check-env.mjs             # Env readiness verifier
│   └── db/                       # migrate, seed, bootstrap-admin, .env.local loader
├── src/
│   ├── app/                      # App Router pages & API route handlers
│   │   ├── api/                  # health, products, auth, admin, user, razorpay, stripe, cron
│   │   ├── [category]/[id]/      # Dynamic category listings & product detail pages
│   │   ├── admin/                # 3-tab Catalog, Orders & Readiness console
│   │   ├── cart/, result/, orders/, wishlist/
│   │   ├── login/, forgot-password/, reset-password/, email-verification/
│   │   ├── portfolio/, help/[topic]/, search/, new-in/
│   │   └── robots.ts, sitemap.ts, icon.svg
│   ├── components/               # HeroDeck, SectionBands, PieceTile, ProductView, BagDrawer, etc.
│   ├── constants/                # Brand copy, categories, sizing chart, promo rules
│   ├── context/                  # StoreContext (synced with Better Auth session)
│   ├── hooks/                    # useFlip (WAAPI FLIP layout transitions)
│   ├── lib/                      # db, auth, identity, storage, razorpay, stripe, email, fulfillment
│   └── types/                    # Shared TypeScript domain interfaces
├── supabase/migrations/          # Public read-only `product-images` bucket policy
├── tests/store.test.mjs          # Asset integrity, SKU, config & secret scan tests
├── DEPLOYMENT.md                 # Complete Windows PowerShell deployment guide
├── SECURITY.md                   # Security architecture & reporting policy
└── vercel.json                   # Vercel daily cron configuration
```

---

## Deployment

Full step-by-step instructions (GitHub → Supabase → Better Auth → Resend → Razorpay → Vercel) live in **[`DEPLOYMENT.md`](DEPLOYMENT.md)**.

## Security

See **[`SECURITY.md`](SECURITY.md)** for the security posture (`app_private` isolation, HMAC webhook verification, CSP, secret handling) and vulnerability reporting process.

## License

MIT © [Akhilesh Kumawat](https://github.com/Akhilkumawat005) — see [LICENSE](LICENSE).
