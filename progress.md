# Progress Log — SELAVA

## Current Snapshot (2026-12-30)
- **Live Site:** https://selava-eosin.vercel.app (`mode: "hybrid-local-demo"`, `source: "postgres"`, `8` shirts)
- **GitHub:** https://github.com/Akhilkumawat005/Selava (**public**; CI run `#3` on `b3883fa` passed; Shields.io badge returns `build: passing`)
- **Live Capabilities:** Database `true` · Auth `true` · Storage `true` · Resend `true` · Razorpay `false` · Stripe `false` · Google OAuth `false`

## Adversarial Review Cycle (2026-12-30)
- **Pass 1 Verdict:** **`FAIL`** — Independent read-only review identified **9 blocking defects (`B-01`–`B-09`)** and 11 non-blocking improvements (`N-01`–`N-11`).
- **Pass 2 Verdict:** **`PASS`** — Independent re-audit verified all `B-01`–`B-09` resolved with zero new blocking regressions (`npm test` 9/9, `npm run typecheck` exit 0, `npm run build` 33/33 routes).
- **Blocking Defects Fixed in Remediation Pass:**
  - **`B-01`:** Stripe `percent_off` coupon rounded differently than `calculateTotals` (`$12.00` vs `$11.80` on `SELAVA10`!). Switched to fixed `amount_off: discountCents, currency` with `idempotencyKey`.
  - **`B-02`:** Wrapped `POST /api/admin/products` (`products` + `product_colorways` inserts) inside `db.transaction(...)` with intra-request duplicate colorway name/SKU validation.
  - **`B-03`:** Removed stale `SEED_PRODUCTS` fallback from `razorpay/order` and `stripe/checkout` (archived/missing DB products now return `404`).
  - **`B-04`:** Removed `?? cws[0]` colorway fallback; invalid `colorName` now returns `400`.
  - **`B-05`:** `POST /api/checkout` now reads Postgres when `db` is configured and disables `clientFallback` whenever DB or live payment gateways are active; monogram stripping normalized consistently.
  - **`B-06`:** `razorpay/order` and `stripe/checkout` now fail closed (`503 database_not_configured`) if `DATABASE_URL` is unset.
  - **`B-07`:** `/api/cron/fulfillment` now handles both Razorpay (`order_*`) and Stripe jobs, orders by `updatedAt ASC`, retires expired sessions, and caps retries (`MAX_ATTEMPTS = 5` → `needs_attention`).
  - **`B-08`:** Extracted pure helpers (`src/lib/email/html.ts`, `src/lib/razorpay/signature.ts`), replaced regex self-checks in `tests/store.test.mjs`, and added real behavioral tests in `tests/logic.test.ts` run via `tsx --test`.
  - **`B-09`:** Downgraded unverified runtime items in `feature_list.json` to `IMPLEMENTED — NOT VERIFIED`, updated `SECURITY.md` (`drizzle-kit` `dev: false` in lockfile, `4 MiB` magic-byte limit, `razorpay/verify` `.max()`), updated `README.md` (`lint` note, `5/5` + `4/4` tests, `4 MiB`).
- **Additional Non-Blocking Fixes Applied:**
  - **`N-01`:** `/api/admin/upload` checks auth BEFORE revealing `storage_not_configured`.
  - **`N-02`:** Added JPEG/PNG/WebP magic-byte check, empty-file rejection, `typeof folder === "string"` guard, `|| "shirts"` fallback, and lowered limit to `4 MiB` (fits Vercel 4.5 MB limit).
  - **`N-03`:** Added `slug`/`id` format regexes, `.trim()`, safe image URL check (`/images/...` or `https://`), `crypto.randomUUID()`, non-empty `PATCH` `.refine()`, and `try/catch` error handling in `admin/products`.
  - **`N-05`:** Wrapped optional merchant notification email in `try/catch` and logged errors without aborting order confirmation timestamp.
  - **`N-09` / `N-10` / `N-11`:** Sanitized upstream Razorpay errors, added `amountMinor >= 100` integer check, `crypto.randomInt` 6-digit order suffix, `safeHref` restricted to `appOrigin`, SHA-256 `timingSafeEqual` bearer comparison in cron, and broadened secret scan (`rzp_live_`, `rzp_test_`, `postgres://`, private keys) across `src/` + `scripts/`.

## Remaining Deferred Non-Blocking Items
- **`N-04`:** Atomic per-size stock decrement inside fulfillment, duplicate-line quantity aggregation, INR-specific free-shipping/promo thresholds, and rate limiting on public checkout endpoints.
- **`N-08` (partial):** Nonce/hash-based CSP (removing `'unsafe-inline'`, kept for Next.js App Router inline hydration/theme bootstrap until middleware is added), and live verification of Razorpay 3DS `form-action` / `COOP` once KYC completes.
- **Dependencies:** `npm audit --omit=dev` shows 12 breaking-upgrade advisories triaged in [`SECURITY.md`](SECURITY.md) — held for owner approval.

## Code Hardening Completed After Pass 2
- **`N-06` resolved:** `POST`/`PATCH /api/user/cart` and `POST /api/user/wishlist` now validate active product/colorway, return `404`/`400`/`409`, cap cart lines at `50`, normalize monograms, handle Postgres `23503`/`23505` cleanly, use `crypto.randomUUID()`, and `.trim()` all strings.
- **Pass 2 minor nits resolved:** `isSafeImageUrl` now blocks `%2e%2e` and backslashes; `cron/fulfillment` bumps `updatedAt` on skipped/non-thrown failures so open jobs can't starve newer ones; `sendVerificationEmail` and `sendPasswordResetEmail` wrapped in `try/catch`; `next.config.mjs` adds HSTS and `https://api.razorpay.com` to `form-action`.

## Remaining External Blockers (Owner Actions)
1. **Razorpay live checkout (`REQ-PAY-RZP`):** Complete PAN/KYC onboarding, add keys in Vercel, register webhook (`payment.captured`, `order.paid`), and redeploy.
2. **Resend custom domain (`REQ-EMAIL-01`):** Verify custom domain DNS and update `EMAIL_FROM` to email external buyers.
3. **Admin promotion (`REQ-ADMIN-01`):** Register at `/login`, verify email, set `$env:ADMIN_USER_ID`, and run `npm run auth:bootstrap-admin`.
