# SELAVA — Complete Step-by-Step Deployment Guide (Windows PowerShell)

Your app is **100% built and verified** across all 30 routes (storefront, portfolio, auth pages, admin console, live Postgres/Storage/Stripe/Resend/Cron APIs). Follow these steps in order to take it from local demo mode to **live production HTTPS on Vercel**.

---

## Step 0 — Pre-Flight Verification (Local)

Open **Windows PowerShell** inside your project folder:

```powershell
cd "C:\Users\AKHILESH KUMAWAT\.gemini\antigravity\scratch\selava"
npm test
npm run typecheck
npm run check:env
npm run build
```

Expected:
- `npm test` → `pass 4, fail 0`
- `npm run typecheck` → exits cleanly with `0` errors
- `npm run build` → `30/30` routes compiled

---

## Step 1 — Push Project to GitHub

1. Create a new empty repository on [github.com/new](https://github.com/new) named `selava` (**do not** add a README or `.gitignore` on GitHub—they already exist here).
2. In PowerShell inside the project folder:

```powershell
git init
git add .
git commit -m "feat: SELAVA storefront and production backend"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/selava.git
git push -u origin main
```

> Double-check `.gitignore` keeps `.env.local` out of Git so secrets are never pushed!

---

## Step 2 — Create Supabase Project (PostgreSQL `app_private` + `product-images` Storage)

1. Sign in at [supabase.com](https://supabase.com) and click **New Project** (choose a region close to your customers, e.g., **Mumbai `ap-south-1`** for India). Save the **Database Password**.
2. Go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` *(never prefix with `NEXT_PUBLIC_`)*
3. Click **Connect** (top bar of Supabase Dashboard) and copy **both** PostgreSQL URLs (replacing `[YOUR-PASSWORD]` with your DB password):
   - **Transaction Pooler (port `6543`)** → `DATABASE_URL`
   - **Direct Connection (port `5432`)** → `MIGRATION_DATABASE_URL`
4. Create `.env.local` by copying `.env.example`:

```powershell
Copy-Item .env.example .env.local
```

5. Paste those values into `.env.local`, then create the `app_private` tables and seed the 8 signature shirts:

```powershell
npm run db:migrate
npm run db:seed
```

6. Open **Supabase Dashboard → SQL Editor → New Query**, paste the entire contents of `supabase/migrations/20261224000000_product_images_storage.sql`, and click **Run**.
   - This creates the public read-only **`product-images`** bucket (5 MiB limit, JPEG/PNG/WebP; only server service-role uploads allowed).
7. Go to **Supabase Dashboard → Project Settings → Data API (Exposed schemas)** and ensure **`app_private` is NOT listed** (leave exposed schemas empty or `public` only).

---

## Step 3 — Generate Security Secrets & Configure Better Auth

In PowerShell, generate two independent random secrets:

```powershell
node -e "console.log('BETTER_AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

Paste both into `.env.local`. Set:
- `NEXT_PUBLIC_APP_URL=http://localhost:3000`
- `BETTER_AUTH_URL=http://localhost:3000`

*(Keep `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` identical on every environment!)*

### Optional: Google OAuth
1. Go to [Google Cloud Console → Credentials → Create OAuth Client ID (Web)](https://console.cloud.google.com/apis/credentials).
2. Add Authorized Redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<YOUR-VERCEL-DOMAIN>/api/auth/callback/google`
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_AUTH_ENABLED=true`, and `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

---

## Step 4 — Configure Resend (Verification, Reset & Order Emails)

1. Sign up at [resend.com](https://resend.com).
2. Go to **Domains → Add Domain** and verify your sending domain via DNS (`TXT` + `MX` records). *(For quick testing you can use Resend's sandbox sender only to your own verified email.)*
3. Go to **API Keys → Create API Key** → copy to `RESEND_API_KEY`.
4. Set:
   - `EMAIL_FROM="SELAVA <atelier@yourdomain.com>"`
   - `EMAIL_CONTACT_TO="your-inbox@yourdomain.com"`

---

## Step 5 — Configure Stripe Checkout & Webhooks (Test Mode First!)

1. Sign up at [stripe.com](https://stripe.com) and toggle **Test mode ON**.
2. Go to **Developers → API Keys** and copy:
   - **Publishable key (`pk_test_...`)** → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - **Secret key (`sk_test_...`)** → `STRIPE_SECRET_KEY`
3. For **local webhook testing**, install Stripe CLI and run:

```powershell
stripe login
stripe listen --forward-to http://127.0.0.1:3000/api/stripe/webhooks
```

Copy the `whsec_...` signing secret it prints into `STRIPE_WEBHOOK_SECRET`.

4. Check readiness before running locally:

```powershell
npm run check:env
npm run dev
```

*(You'll configure the **production** Stripe webhook endpoint right after Vercel gives you your live `https://` URL in Step 6!)*

---

## Step 6 — Deploy to Vercel

1. Sign in at [vercel.com/new](https://vercel.com/new) and **Import** your `selava` GitHub repository.
2. Keep defaults:
   - Framework Preset: **Next.js**
   - Build Command: `npm run build`
   - Output Directory: `.next`
3. Open **Environment Variables** and add every variable from `.env.local` for **Production** (and Preview if desired), **updating the origin URLs to your Vercel domain**:
   - `NEXT_PUBLIC_APP_URL=https://<your-project>.vercel.app`
   - `BETTER_AUTH_URL=https://<your-project>.vercel.app`
4. Click **Deploy**. Vercel also automatically picks up `vercel.json` to schedule `/api/cron/fulfillment` every **5 minutes** using your `CRON_SECRET`.

---

## Step 7 — Connect Production Stripe Webhook & Promote Your Admin

1. Once deployed, copy your live URL (e.g. `https://selava-store.vercel.app`).
2. In **Stripe Dashboard → Developers → Webhooks → Add endpoint**:
   - **Endpoint URL:** `https://<your-project>.vercel.app/api/stripe/webhooks`
   - **Events to listen to:**
     - `checkout.session.completed`
     - `checkout.session.async_payment_succeeded`
   - Click **Add endpoint**, reveal its **Signing secret (`whsec_...`)**, paste it into **Vercel → Settings → Environment Variables → `STRIPE_WEBHOOK_SECRET`**, and click **Redeploy** in Vercel.
3. Visit `https://<your-project>.vercel.app/login`, **register** your own admin email account, click the verification link in your inbox (lands on `/email-verification`), then copy your user `id` from **Supabase → Table Editor → `app_private.user`**.
4. In PowerShell, promote yourself to admin:

```powershell
$env:ADMIN_USER_ID="<YOUR_USER_ID>"
$env:MIGRATION_DATABASE_URL="<YOUR_DIRECT_SUPABASE_URL>"
npm run auth:bootstrap-admin
```

---

## Step 8 — Final Live Verification Checklist

1. Open `https://<your-project>.vercel.app/api/health` — verify **every flag** (`database`, `auth`, `storage`, `stripeCheckout`, `stripeWebhooks`, `resendEmail`) reads `true` and `mode` reads `"live-production"`.
2. Open `https://<your-project>.vercel.app/admin` → **API & Architecture** → click **Check backend readiness** — verify all pills show **LIVE**.
3. Open `https://<your-project>.vercel.app/api/products` — verify `"source": "postgres"` and `"count": 8`.
4. Test uploading a shirt photo inside `/admin` → confirms it writes to Supabase Storage `product-images` and previews live.
5. Complete a **Stripe Test card** purchase (`4242 4242 4242 4242`, any future date, any CVC):
   - `/cart` redirects to hosted Stripe Checkout
   - After payment, redirects to `/result?session_id=cs_test_...` which polls `/api/stripe/session` until webhook fulfills the order
   - Verify row created in `app_private.orders`, receipt email arrives via Resend, and `/orders` displays it!
6. When ready for **real money**, swap `pk_test_...`, `sk_test_...`, and test `whsec_...` with **Live Mode** keys in Vercel and redeploy.

---

## Quick Troubleshooting

| Symptom | Fix |
|---|---|
| `503 stripe_not_configured` | Set `STRIPE_SECRET_KEY` in Vercel & redeploy |
| `Invalid webhook signature` (`400`) | Make sure `STRIPE_WEBHOOK_SECRET` matches the exact endpoint URL & mode (Test vs Live) |
| `auth_not_configured` (`503`) | Check `DATABASE_URL`, `BETTER_AUTH_SECRET`, and exact `BETTER_AUTH_URL` match |
| Supabase upload error | Confirm you ran `supabase/migrations/20261224000000_product_images_storage.sql` and set `SUPABASE_SERVICE_ROLE_KEY` |
| `401 Unauthorized` on `/api/cron/fulfillment` | Ensure `CRON_SECRET` is set in Vercel Production env vars (Vercel sends `Authorization: Bearer <CRON_SECRET>`) |
| DB prepared statement error | Confirm `DATABASE_URL` uses Transaction Pooler (`port 6543`); `prepare: false` is already set in `src/lib/db/index.ts` |
