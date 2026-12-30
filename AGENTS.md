# AGENTS.md — SELAVA Operating Instructions

Concise root instructions for coding agents working in this repository. Keep this file small; link to authoritative files instead of duplicating them.

## Project Context
- **Mode / Domain / Tier:** Brownfield · Full-stack Web E-Commerce & Editorial Portfolio · **Tier 2** (production MVP / flagship portfolio project).
- **Authoritative Docs:** [`README.md`](README.md) (architecture, ER/sequence diagrams, routes, env vars) · [`DEPLOYMENT.md`](DEPLOYMENT.md) (step-by-step deploy) · [`SECURITY.md`](SECURITY.md) (controls & dependency advisories) · [`feature_list.json`](feature_list.json) (requirements traceability) · [`progress.md`](progress.md) (current status & blockers).

## Verified Commands
Run from repo root (`Node 20+`, CI uses `Node 22`):
- `npm test` — Node + `tsx` behavioral & static test suite (`tests/*.test.mjs` & `tests/*.test.ts`)
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — production Next.js build (`33` routes)
- `npm run check:env` — checks `.env.local` readiness (never print or commit `.env.local`)
- `npm run db:migrate` / `npm run db:seed` / `npm run auth:bootstrap-admin` — CLI scripts (auto-load `.env.local` via `scripts/db/load-env.ts`)
- *Note:* `npm run lint` is not yet configured (`eslint` is not installed); do not add it to CI until ESLint is approved and installed.

## Non-Negotiable Architecture & Security Boundaries
1. **Isolated DB schema:** All tables belong inside `app_private` with `PUBLIC`, `anon`, and `authenticated` privileges revoked. Never expose `app_private` via PostgREST.
2. **Fail-closed admin & cron routes:** `/api/admin/products` and `/api/admin/upload` check auth BEFORE storage/DB and must return `503 auth_not_configured` if auth is unconfigured and `401` without a verified admin session (`src/lib/identity/principal.ts`). `/api/cron/fulfillment` accepts only SHA-256 timing-safe `Authorization: Bearer <CRON_SECRET>`.
3. **Server-priced checkout:** Never trust client prices or totals. Recompute prices, monogram fees, promos, and shipping server-side and persist immutable `checkout_intents` snapshots.
4. **Match exact colorway & fail closed on DB:** When Postgres is configured, checkout routes must reject archived/missing products (`404`) and unknown colorways (`400`)—never fall back to stale seed records or colorway 0—and refuse to create live payment orders if `DATABASE_URL` is absent (`503`).
5. **Email & input safety:** Escape all dynamic HTML and restrict links strictly to `appOrigin` via `src/lib/email/html.ts`. Keep `.max(...)` and `.trim()` bounds on Zod schemas.
6. **External call timeouts:** Bound outbound `fetch` calls with `AbortSignal.timeout(...)` and isolate per-job errors in cron loops.
7. **Secrets & OS safety:** Never read, print, or commit `.env.local`, `service_role`, DB URLs, or API keys. Never install breaking dependency upgrades (`npm audit fix --force`) without explicit owner approval. Never edit already-applied migrations (`0000_selava_app_private.sql`); add new migrations instead.

## Verification & Status Rules
- Use only: `NOT STARTED`, `IN PROGRESS`, `IMPLEMENTED — NOT VERIFIED`, `VERIFIED`, `BLOCKED`, `NOT APPLICABLE`.
- Do not mark a feature `VERIFIED` without executed command/runtime evidence. Update `feature_list.json` and `progress.md` after every verified slice.
- Do not fabricate metrics, benchmarks, users, revenue, or payment readiness.
