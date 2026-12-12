import "server-only";

import { z } from "zod";

// Validated once at import time, so a missing or malformed variable fails at
// boot with a readable message instead of as an undefined deep inside a
// webhook handler in production.
//
// Payment and email keys are optional until those slices are built; tighten
// them to required as each integration lands.
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // Public origin, used for absolute URLs in emails and payment redirects.
  APP_URL: z.url().default("http://localhost:3000"),

  // Supabase Postgres. DATABASE_URL = transaction pooler (6543) for the app;
  // DIRECT_URL = session pooler (5432), used only by the Prisma CLI.
  DATABASE_URL: z.url(),
  DIRECT_URL: z.url().optional(),

  // Bachs (https://docs.bachs.io). sk_sandbox_ keys go with the sandbox base URL.
  BACHS_SECRET_KEY: z.string().startsWith("sk_").optional(),
  BACHS_WEBHOOK_SECRET: z.string().min(1).optional(),
  BACHS_API_BASE_URL: z.url().default("https://sandbox-api.bachs.io"),

  // Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it the
  // cron routes refuse every request in production.
  CRON_SECRET: z.string().min(16).optional(),

  // Resend.
  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  EMAIL_FROM: z.string().min(1).optional(),
  ADMIN_NOTIFICATION_EMAIL: z.email().optional(),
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
