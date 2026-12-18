import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Currency } from "@/lib/money";

import { SOLD } from "./customers";

// Plain totals from the orders table, in Toronto time. Callers have passed
// requireAdmin().

export type MonthRow = { month: string; currency: Currency; total: number; orders: number };

export async function getSales() {
  const sold = Prisma.join(SOLD.map((s) => Prisma.sql`${s}::"OrderStatus"`));
  const [months, top] = await Promise.all([
    db.$queryRaw<Array<{ month: Date; currency: Currency; total: bigint; orders: bigint }>>`
      SELECT date_trunc('month', "paidAt" AT TIME ZONE 'America/Toronto') AS month, currency, SUM(total) AS total, COUNT(*) AS orders
      FROM "Order"
      WHERE status IN (${sold}) AND "paidAt" >= (now() AT TIME ZONE 'America/Toronto') - interval '12 months'
      GROUP BY 1, 2
      ORDER BY 1 DESC`,
    db.$queryRaw<Array<{ name: string; quantity: bigint; image: string | null }>>`
      SELECT l.name, SUM(l.quantity) AS quantity, MAX(l."imageUrl") AS image
      FROM "OrderLine" l JOIN "Order" o ON o.id = l."orderId"
      WHERE o.status IN (${sold}) AND o."paidAt" >= now() - interval '90 days'
      GROUP BY l.name
      ORDER BY 2 DESC
      LIMIT 5`,
  ]);
  return {
    months: months.map((m) => ({
      month: m.month.toISOString().slice(0, 7),
      currency: m.currency,
      total: Number(m.total),
      orders: Number(m.orders),
    })) satisfies MonthRow[],
    top: top.map((t) => ({ name: t.name, quantity: Number(t.quantity), image: t.image })),
  };
}
