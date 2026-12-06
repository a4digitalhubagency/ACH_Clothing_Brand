# ACH

Online store for ACH (Anything Can Happen), a luxury fashion label selling to Nigeria, the US, Canada and Europe.

## Stack

| Concern | Choice |
| --- | --- |
| App | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS v4, tokens in `src/app/globals.css` |
| Data | Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg`) on Supabase Postgres |
| Payments | Bachs (NGN + USD), behind an internal provider interface |
| Email | Resend |
| Hosting | Vercel |

One Next.js app, with no separate API service. Writes go through Server Actions. Route Handlers exist only for things that need a URL: payment webhooks and cron jobs.

## Setup

```bash
npm install                 # also runs `prisma generate` (postinstall)
cp .env.example .env        # then fill in the values
npm run db:migrate          # create and apply migrations (uses DIRECT_URL)
npm run dev
```

## Two database URLs

| Var | Port | Used by | Why |
| --- | --- | --- | --- |
| `DATABASE_URL` | 6543 (transaction pooler) | the app at runtime, `src/lib/db.ts` | Every serverless instance opens its own connections. The pooler stops a traffic spike from exhausting Postgres. |
| `DIRECT_URL` | 5432 (session pooler) | the Prisma CLI, `prisma.config.ts` | Migrations need session features that transaction pooling breaks. |

## Scripts

| Script | Does |
| --- | --- |
| `dev` / `build` / `start` | Next.js |
| `typecheck` | Generates route types (`LayoutProps`, `PageProps`), then runs `tsc` |
| `lint` | ESLint |
| `db:generate` | Regenerates the Prisma client into `src/generated/prisma` (gitignored) |
| `db:migrate` | `prisma migrate dev` |
| `db:deploy` | `prisma migrate deploy` (production) |
| `db:studio` | Prisma Studio |

## Layout

```
src/
  app/         routes only: thin pages and layouts
  features/    catalog, cart, checkout, orders, account, admin (added per slice)
  components/  shared UI primitives and layout
  lib/         db, env, payments (provider interface + Bachs adapter), email
  generated/   Prisma client (generated, not committed)
```

## Conventions

- Money is an integer in minor units plus an ISO currency code. Bachs takes decimal strings, so convert only inside the Bachs adapter.
- Orders are paid when the payment webhook says so. The redirect back from checkout is never trusted.
- Webhook handlers are idempotent and deduplicate on the provider's event id, because delivery is at-least-once.
- `src/lib/env.ts` validates env vars at boot. Add new variables there and to `.env.example`.
- Read `node_modules/next/dist/docs/` before using a Next.js API. Version 16 differs from older docs and training data.
