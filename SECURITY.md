# Security Policy

## Architecture Safeguards

- **Schema Isolation:** All application tables live inside `app_private` with PostgREST `PUBLIC` / `anon` / `authenticated` privileges revoked.
- **Identity Boundary:** Server routes derive identity exclusively from verified Better Auth session cookies (`src/lib/identity/principal.ts`). User `role` cannot be assigned during sign-up.
- **Storage Least Privilege:** The `product-images` bucket permits public reads only; writes require server-side `SUPABASE_SERVICE_ROLE_KEY` via `/api/admin/upload` (JPEG/PNG/WebP magic-byte validated, 4 MiB limit to fit Vercel serverless limits).
- **Payment Integrity:** Order totals, monogram fees, promo discounts, and shipping are computed strictly server-side from catalog records. Razorpay and Stripe signatures are verified using constant-time HMAC comparison before order fulfillment.
- **Defense-in-Depth Headers:** `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` are served on every response.
- **Cron Protection:** `/api/cron/fulfillment` requires `Authorization: Bearer <CRON_SECRET>` using timing-safe comparison; `x-vercel-cron` alone is rejected.
- **Fail-Closed Admin Guards:** `/api/admin/products` and `/api/admin/upload` authenticate first and return `503 auth_not_configured` if auth secrets are absent (or `401` if unauthenticated/non-admin) before revealing storage/DB state.
- **Output Encoding in Email:** `src/lib/email/html.ts` HTML-escapes all dynamic customer, order, and gift-note fields and restricts verification/reset links strictly to the canonical app origin.
- **Bounded External Calls & Input Limits:** Razorpay order/payment calls enforce a 10-second `AbortSignal.timeout`; Zod schemas trim and cap string/array sizes across checkout, verify, cart, wishlist, and admin routes; `next.config.mjs` also sets `Strict-Transport-Security` and includes `https://api.razorpay.com` in `form-action`.
- **Secrets Hygiene:** Never commit `.env.local` or paste live secrets into issues or pull requests.

## Dependency Advisories (Audited 2026-12-30)

`npm audit --omit=dev` reports **12 advisories** (5 moderate, 7 high), all requiring breaking major upgrades held for explicit owner approval:

| Package | Severity | Reachability & Current Mitigation | Planned Fix |
| --- | --- | --- | --- |
| `zod` (`<4.6.6`, installed `3.25.76`) | High | Runtime request parsing — mitigated by explicit `.max()` caps on arrays and strings | Upgrade to `zod@4` with schema migration & full test pass |
| `next` / `postcss` (`<=8.5.22`, installed `8.4.31`) | High | Build-time local CSS only (`globals.css`), never parses untrusted user CSS | Upgrade to Next.js 16 (requires ESLint CLI migration) |
| `resend` (`4.8.0`) → `domutils` | High | App passes raw escaped HTML strings (no untrusted template parsing) | Upgrade to `resend@6` and verify test delivery |
| `drizzle-kit` (`0.31.11`) → `esbuild` | Moderate | Listed in `devDependencies`, though `package-lock.json` marks it `dev: false`; CLI migration tool only | Upgrade when Drizzle Kit ships patched loader |

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for suspected security vulnerabilities. Report issues privately via GitHub Security Advisories on this repository with reproduction steps and impact details.
