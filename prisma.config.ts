import "dotenv/config";
import { defineConfig } from "prisma/config";

// The Prisma CLI (migrate, studio, db pull) uses this URL. It must be a
// session-mode connection (Supabase session pooler or direct, port 5432), not
// the transaction pooler (6543): migrations need
// session-level features (advisory locks, prepared statements) that
// PgBouncer-style transaction pooling does not provide.
// The app at runtime uses DATABASE_URL (pooled) through src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"],
  },
});
