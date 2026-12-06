import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

// Runtime queries go through Supabase's transaction pooler (DATABASE_URL, port
// 6543). On Vercel every function instance opens its own connections, so
// without the pooler a traffic spike exhausts Postgres' connection limit.
//
// In dev, Next's hot reload re-evaluates this module on every change; caching
// the client on globalThis stops each reload from leaking a new pool.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
