# Case Study — SELAVA

## Problem & Users
Independent apparel labels and CSE developers building e-commerce portfolios often face two extremes: static UI mockups that trust client-side prices, or Stripe-only starters that fail to run locally without paid keys and block Indian founders where Stripe onboarding is invite-only. **SELAVA** serves shoppers browsing small-batch shirting and reviewers inspecting a full-stack, India-first e-commerce architecture.

## Solution & Differentiators
- **Dual-mode runtime:** Runs zero-config locally with an 8-shirt seed catalog while activating Supabase PostgreSQL (`app_private`), Better Auth, Supabase Storage, Resend, and Razorpay/Stripe seamlessly as environment variables are provided.
- **Editorial shirting UI:** Condensed **Archivo Variable** + **Geist** typography, fixed neutral light/dark themes, hero masthead & fanned card deck, WAAPI FLIP density toggle, size recommender, cuff monogramming, and instant Fuse.js search.
- **Least-privilege backend:** All 12 database tables live inside an isolated `app_private` schema with PostgREST `PUBLIC`/`anon`/`authenticated` privileges revoked.

## Key Engineering Trade-offs
| Decision | Why Chosen | Trade-off |
| --- | --- | --- |
| Modular monolith (Next.js App Router) | Keeps UI, APIs, auth, and fulfillment co-located with shared Zod/TS types and zero microservice overhead | Serverless cold starts and platform cron limits |
| Native Razorpay REST + `crypto.timingSafeEqual` | Zero extra SDK bloat and India-first UPI/Card support where Stripe is invite-only | Manual REST error/timeout handling (`AbortSignal.timeout(10_000)`) |
| `prepare: false` Postgres driver | Compatible with Supabase PgBouncer Transaction Pooler (`port 6543`) | Disables prepared-statement caching |
| Daily cron (`0 0 * * *`) | Runs free on Vercel Hobby plan | Slower recovery sweep than 5-minute Pro cron |
| Immutable `checkout_intents` snapshots + fixed `amount_off` coupons | Prevents price tampering, preserves order history if catalog changes/archives, and ensures exact minor-unit reconciliation with Stripe/Razorpay | Requires storing JSONB snapshots and creating one-time idempotent coupons |

## Security & Hardening Highlights
- Closed **fail-open admin guards** (`/api/admin/products`, `/api/admin/upload`) so auth runs before storage/DB checks and fails closed with `503`.
- Wrapped admin product + colorway inserts in **`db.transaction(...)`**, enforced **strict colorway matching (`400`)**, **rejected archived DB products (`404`)**, and required DB snapshots before creating live payment orders (`503`).
- Switched Stripe promo coupons from `percent_off` to exact **`amount_off: discountCents`** so minor-unit totals reconcile cleanly on every shirt and promo.
- Added **`escapeHtml()` / `safeHref()`** (`src/lib/email/html.ts`), **magic-byte 4 MiB upload checks**, **Zod `.trim()`/`.max()` bounds**, SHA-256 `timingSafeEqual` `Bearer CRON_SECRET` auth, multi-provider cron recovery (`MAX_ATTEMPTS = 5`), and CSP/`X-Frame-Options: DENY`/`nosniff`/`Permissions-Policy`.
- Triaged `npm audit --omit=dev` advisories transparently in [`../SECURITY.md`](../SECURITY.md) without forcing blind breaking upgrades.

## Verified Evidence
- **Live deployment:** https://selava-eosin.vercel.app (`/api/health` returns `database`, `auth`, `storage`, `resendEmail` live; `/api/products` serves `source: "postgres"`, `8` shirts).
- **CI:** Public GitHub Actions workflow passes on `main` (run `#3` on `b3883fa`; Shields.io badge `build: passing`).
- **Automated suites:** `tests/store.test.mjs` (`5/5` — images, screenshots, SKU/hex, migrations/configs, secret & local-path scan) + `tests/logic.test.ts` (`4/4` — minor-unit promo reconciliation, `escapeHtml`/`safeHref`, Razorpay HMAC verification).
- **Independent review:** Pass 1 caught 9 real blocking bugs (`B-01`–`B-09`) which were remediated before release; see [`../progress.md`](../progress.md) for the exact log.
- *No traffic, revenue, conversion, or Lighthouse benchmark numbers are claimed because none have been measured in production.*

## Honest Limitations & Next Steps
- Live INR payments await Razorpay PAN/KYC completion (`503` fail-closed until configured).
- Resend sandbox sender (`onboarding@resend.dev`) requires custom domain DNS verification to email external buyers.
- Planned next: approved `zod@4` / `next@16` / `resend@6` upgrades, ESLint CLI CI gate, additive DB `CHECK` constraints & atomic stock decrement, Playwright E2E + `axe-core`, and formal DPDP privacy notice + deletion flow before commercial launch.
