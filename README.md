# SELAVA — Architectural Shirting Portfolio & Storefront

A contemporary shirt brand portfolio and full-flow e-commerce storefront built with **Next.js App Router, TypeScript, Tailwind CSS, Variable Archivo + Geist typography, Motion, Fuse.js, Zod, and Sonner**.

Inspired by the architecture of `MarcosCamara01/ecommerce-template` (Storefront, Identity/Principal, Shopping Cart & Wishlist repositories, Catalog Operations Admin Studio, and Snapshot-based Payments & Fulfillment).

## Quick Start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Demo Accounts

- **Shopper**: `demo@selava-example.com` / `selava-demo`
- **Admin Studio**: `admin@selava-example.com` / `selava-admin`
- Or click the one-click Demo buttons on `/login`.

## Upgrading to Live Production Payments & Database

This build stores catalog, cart, wishlist, demo auth, and order history locally in `localStorage` so it runs cleanly with zero external credentials. When you are ready to accept real orders:

1. **Database**: Swap `StoreContext` repositories for Drizzle ORM + Supabase PostgreSQL (`app_private` schema).
2. **Auth**: Connect Better Auth (`/api/auth/[...all]`) with email verification and Google OAuth.
3. **Storage**: Upload shirt photos to a public Supabase Storage `product-images` bucket.
4. **Payments**: Wire `/cart` Checkout to Stripe Checkout Sessions with server-priced line items and `/api/stripe/webhooks`.
5. **Email**: Send order confirmations through Resend using idempotent keys.
