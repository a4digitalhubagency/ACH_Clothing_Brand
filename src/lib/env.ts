import "server-only";

import { z } from "zod";

// Validated once at import time, so a missing or malformed variable fails at
// boot with a readable message instead of as an undefined deep inside a
// webhook handler in production.
//
// Payment and email keys are optional until those slices are built; tighten
// them to required as each integration lands.
// `KEY=""` in .env means "not set", so copying .env.example never fails boot.
const unset = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // Public origin, used for absolute URLs in emails and payment redirects.
  APP_URL: z.url().default("http://localhost:3000"),

  // Supabase Postgres. DATABASE_URL = transaction pooler (6543) for the app;
  // DIRECT_URL = session pooler (5432), used only by the Prisma CLI.
  DATABASE_URL: z.url(),
  DIRECT_URL: unset(z.url()),

  // Which payment provider checkout uses. Unset: "test" in development, none
  // in production (checkout says payments aren't on yet). Setting "test" on a
  // deployed preview is allowed; never on the live store.
  PAYMENT_PROVIDER: unset(z.enum(["test", "stripe"])),
  // Signs the test provider's webhooks. Defaults to a fixed dev value.
  TEST_PAYMENTS_SECRET: unset(z.string().min(16)),

  // Stripe (https://docs.stripe.com). The secret key (sk_test_ while
  // trying it, sk_live_ for real; a restricted rk_ key with Checkout
  // Sessions write works too) and the signing secret of the webhook endpoint.
  STRIPE_SECRET_KEY: unset(z.string().regex(/^(sk|rk)_(test|live)_/, "Expected an sk_test_, sk_live_ or rk_ key")),
  STRIPE_WEBHOOK_SECRET: unset(z.string().startsWith("whsec_", "Expected the endpoint's whsec_ signing secret")),
  // Only to override the API host (tests); normally left unset.
  STRIPE_API_BASE_URL: unset(z.url()),

  // Bachs (https://docs.bachs.io) takes naira orders when both keys are set;
  // everything else stays on Stripe. sk_sandbox_ keys use the sandbox.
  BACHS_SECRET_KEY: unset(z.string().regex(/^sk_(sandbox|live)_/, "Expected an sk_sandbox_ or sk_live_ key")),
  BACHS_WEBHOOK_SECRET: unset(z.string().min(16)),
  // Only to override the API host (tests); normally left unset.
  BACHS_API_BASE_URL: unset(z.url()),

  // Shippo, for buying courier labels from the admin: the API token from
  // Settings → API (shippo_test_ while trying it, shippo_live_ for real).
  SHIPPO_API_TOKEN: unset(z.string().regex(/^shippo_(test|live)_/, "Expected a shippo_test_ or shippo_live_ token")),
  // Only to override the API host; normally left unset.
  SHIPPO_API_BASE_URL: unset(z.url()),
  // Where parcels are picked up from, printed on every label.
  SHIP_FROM_NAME: unset(z.string().min(1)),
  SHIP_FROM_STREET: unset(z.string().min(1)),
  SHIP_FROM_CITY: unset(z.string().min(1)),
  SHIP_FROM_PROVINCE: unset(z.string().min(1)),
  SHIP_FROM_POSTAL: unset(z.string().min(1)),
  SHIP_FROM_COUNTRY: z.preprocess((v) => (v === "" ? undefined : v), z.string().length(2).default("CA")),
  SHIP_FROM_PHONE: unset(z.string().min(1)),
  SHIP_FROM_EMAIL: unset(z.email()),

  // Cloudinary, for product photos uploaded in the admin: the "API environment
  // variable" from the Cloudinary dashboard, cloudinary://key:secret@cloud.
  // Unset in development: photos are saved under public/uploads instead.
  CLOUDINARY_URL: unset(z.string().regex(/^cloudinary:\/\/[^:]+:[^@]+@[\w-]+$/, "Expected cloudinary://key:secret@cloud")),

  // Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it the
  // cron routes refuse every request in production.
  CRON_SECRET: unset(z.string().min(16)),

  // Resend.
  RESEND_API_KEY: unset(z.string().startsWith("re_")),
  EMAIL_FROM: unset(z.string().min(1)),
  ADMIN_NOTIFICATION_EMAIL: unset(z.email()),
  // The one address that can sign in to /admin. Defaults to ADMIN_NOTIFICATION_EMAIL.
  ADMIN_EMAIL: unset(z.email()),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    z.prettifyError(parsed.error),
  );
  throw new Error("Invalid environment variables");
}

export const env = parsed.data;
