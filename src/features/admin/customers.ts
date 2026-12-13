import "server-only";

import type { OrderStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Currency } from "@/lib/money";

// Customers are the people who paid for something, keyed by email, whether
// they checked out as a guest or with an account. Callers have passed
// requireAdmin().

/** Orders that count as sales: paid, and not cancelled or refunded. */
export const SOLD: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

export type CustomerRow = {
  email: string;
  name: string;
  orders: number;
  spent: Array<{ currency: Currency; total: number }>;
  lastOrderAt: Date;
  hasAccount: boolean;
};

export async function listCustomers(q?: string): Promise<CustomerRow[]> {
  const search = q?.trim();
  const orders = await db.order.findMany({
    where: {
      status: { in: SOLD },
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" } },
              { shipFirstName: { contains: search, mode: "insensitive" } },
              { shipLastName: { contains: search, mode: "insensitive" } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    },
    select: { email: true, shipFirstName: true, shipLastName: true, currency: true, total: true, paidAt: true, createdAt: true, userId: true },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });

  const byEmail = new Map<string, CustomerRow>();
  for (const o of orders) {
    const email = o.email.toLowerCase();
    let c = byEmail.get(email);
    if (!c) {
      c = { email, name: `${o.shipFirstName} ${o.shipLastName}`, orders: 0, spent: [], lastOrderAt: o.paidAt ?? o.createdAt, hasAccount: false };
      byEmail.set(email, c);
    }
    c.orders++;
    c.hasAccount ||= o.userId !== null;
    const cur = o.currency as Currency;
    const s = c.spent.find((x) => x.currency === cur);
    if (s) s.total += o.total;
    else c.spent.push({ currency: cur, total: o.total });
  }
  return [...byEmail.values()];
}

export async function getCustomer(email: string) {
  const address = email.toLowerCase();
  const [orders, user] = await Promise.all([
    db.order.findMany({
      where: { email: { equals: address, mode: "insensitive" } },
      select: {
        id: true,
        code: true,
        status: true,
        currency: true,
        total: true,
        createdAt: true,
        paidAt: true,
        shipFirstName: true,
        shipLastName: true,
        shipCity: true,
        shipCountryCode: true,
        shipLine1: true,
        shipLine2: true,
        shipRegion: true,
        shipPostalCode: true,
        phone: true,
        lines: { select: { name: true, size: true, quantity: true, imageUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.user.findUnique({ where: { email: address }, select: { createdAt: true } }),
  ]);
  if (orders.length === 0 && !user) return null;
  return { email: address, orders, accountSince: user?.createdAt ?? null };
}
