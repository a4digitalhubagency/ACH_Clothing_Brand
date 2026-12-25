# ACH

Online store for ACH, a fashion label.

Built with Next.js, Prisma (Supabase Postgres), Stripe payments (Bachs for naira) and Resend email. Hosted on Vercel.

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

`npm run db:deploy` applies the migrations; `npm run db:seed` adds categories, shipping zones and sample products.

## Going live

Against the production database:

```bash
npm run db:deploy
SEED_SAMPLES=false npm run db:seed   # categories and shipping zones only
```

The client adds the real products in the admin. Product photos need `CLOUDINARY_URL`.
