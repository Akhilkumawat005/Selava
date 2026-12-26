# Security Policy

## Architecture Safeguards

- **Schema Isolation:** All application tables live inside `app_private` with PostgREST `PUBLIC` / `anon` / `authenticated` privileges revoked.
- **Identity Boundary:** Server routes derive identity exclusively from verified Better Auth session cookies (`src/lib/identity/principal.ts`). User `role` cannot be assigned during sign-up.
- **Storage Least Privilege:** The `product-images` bucket permits public reads only; writes require server-side `SUPABASE_SERVICE_ROLE_KEY` via `/api/admin/upload` (JPEG/PNG/WebP, 5 MiB limit).
- **Payment Integrity:** Order totals, monogram fees, promo discounts, and shipping are computed strictly server-side from catalog records. Razorpay and Stripe signatures are verified using constant-time HMAC comparison before order fulfillment.
- **Defense-in-Depth Headers:** `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` are served on every response.
- **Cron Protection:** `/api/cron/fulfillment` requires `Authorization: Bearer <CRON_SECRET>` using timing-safe comparison; `x-vercel-cron` alone is rejected.
- **Secrets Hygiene:** Never commit `.env.local` or paste live secrets into issues or pull requests.

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for suspected security vulnerabilities. Report issues privately via GitHub Security Advisories on this repository with reproduction steps and impact details.
