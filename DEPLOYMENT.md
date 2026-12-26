# SELAVA — Complete Deployment Guide (Vercel + Supabase + Better Auth + Resend + Razorpay)

**Live Deployment:** https://selava-eosin.vercel.app  
**Repository:** https://github.com/Akhilkumawat005/Selava

All backend layers are already wired. Unconfigured payment gateways fail closed cleanly (`503`) so the storefront can deploy live before payment KYC is completed.

---

## 1. Local Pre-Flight

```powershell
npm ci
npm test
npm run typecheck
npm run check:env
npm run build
```

## 2. Supabase (`app_private` DB + `product-images` Storage)

1. Create a project at [supabase.com](https://supabase.com) (recommended: **Mumbai `ap-south-1`**).
2. Save `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from **Project Settings → API**.
3. Save `DATABASE_URL` (Transaction Pooler, port `6543`) and `MIGRATION_DATABASE_URL` (Direct/Session Pooler, port `5432`) from **Connect**.
4. Copy `.env.example` → `.env.local`, paste the values, and run:
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
5. Run `supabase/migrations/20261224000000_product_images_storage.sql` inside the **Supabase SQL Editor** to create the public read-only `product-images` bucket.
6. Confirm `app_private` is **not** listed under **Project Settings → Data API → Exposed schemas**.

## 3. Security Secrets & Better Auth

```powershell
node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

Keep `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` **identical** on every environment (no trailing slash).  
On Vercel: set `NEXT_PUBLIC_APP_URL` as **Config**; keep secrets as **Sensitive/Secret**.

## 4. Resend Transactional Email

1. Create an API key at [resend.com](https://resend.com) → `RESEND_API_KEY`.
2. For initial testing (no domain needed):
   - `EMAIL_FROM="SELAVA <onboarding@resend.dev>"`
   - `EMAIL_CONTACT_TO="your-resend-signup-email@gmail.com"`
3. Once you verify your own domain in Resend, update `EMAIL_FROM` to `"SELAVA <atelier@yourdomain.com>"`.

## 5. Vercel Deployment

1. Import `Akhilkumawat005/Selava` at [vercel.com/new](https://vercel.com/new).
2. Add your environment variables from `.env.local` (skip `RAZORPAY_*`, `STRIPE_*`, and `GOOGLE_*` if not using them yet).
3. Deploy. Match both `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to your exact Vercel URL (`https://selava-eosin.vercel.app`) and **Redeploy**.
4. `vercel.json` schedules `/api/cron/fulfillment` once daily (`0 0 * * *`), compatible with the free **Vercel Hobby** plan.

## 6. Promote Your Admin Account

1. Register at `/login` and click the confirmation email link.
2. Copy your user `id` from **Supabase → Table Editor → `app_private` → `user`**.
3. Run:
   ```powershell
   $env:ADMIN_USER_ID="<YOUR_USER_ID>"
   npm run auth:bootstrap-admin
   ```

## 7. Enabling Live Payments Later (India: Razorpay)

1. Sign up at [razorpay.com](https://razorpay.com) and complete KYC (or Test Mode after PAN onboarding).
2. Generate API keys and add in **Vercel → Settings → Environment Variables**:
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` (`rzp_test_...` / `rzp_live_...`)
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
3. Create a Razorpay Webhook pointing to `https://selava-eosin.vercel.app/api/razorpay/webhooks` for `payment.captured` and `order.paid`, matching `RAZORPAY_WEBHOOK_SECRET`.
4. **Redeploy** on Vercel. `/cart` automatically upgrades to **`Pay with Razorpay (UPI / Card)`**.

*(For non-India accounts, set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` and point Stripe webhooks to `/api/stripe/webhooks`.)*
