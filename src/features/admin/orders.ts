import "server-only";

import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Currency } from "@/lib/money";

// What the admin reads. Callers have already passed requireAdmin().

/** Paid and not yet handed to a courier. */
export const TO_SHIP: OrderStatus[] = ["PAID", "PROCESSING"];

const regions = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => regions.of(code) ?? code;

/** Midnight in Toronto, where the store is run. Asks the zone for its offset, so daylight saving is right. */
function startOfStoreDay(now = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  // The offset at 00:00 UTC that day is Toronto's the evening before, which is
  // also its offset at local midnight: the clocks change at 2am, not midnight.
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: "America/Toronto", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${day}T00:00:00Z`))
    .find((p) => p.type === "timeZoneName")?.value;
  const offset = zone?.replace("GMT", "") || "+00:00";
  return new Date(`${day}T00:00:00${offset}`);
}

const cardSelect = {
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
  lines: { select: { name: true, size: true, quantity: true, imageUrl: true } },
} satisfies Prisma.OrderSelect;

export type OrderCard = Prisma.OrderGetPayload<{ select: typeof cardSelect }>;

/**
 * Orders whose payment needs a person: underpaid, or paid after the piece
 * sold. Flagged by the webhook; cleared when the owner marks it handled.
 */
async function needingAttention() {
  const flagged = await db.order.findMany({
    where: { events: { some: { type: "needs_attention" } } },
    select: { ...cardSelect, events: { where: { type: { in: ["needs_attention", "attention_resolved"] } }, orderBy: { createdAt: "asc" }, select: { type: true, note: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return flagged
    .filter((o) => o.events.at(-1)?.type === "needs_attention")
    .map(({ events, ...o }) => ({ ...o, problem: events.at(-1)!.note }));
}

export async function getToday() {
  const since = startOfStoreDay();
  const [toShip, attention, sales] = await Promise.all([
    db.order.findMany({ where: { status: { in: TO_SHIP } }, select: cardSelect, orderBy: { paidAt: "asc" } }),
    needingAttention(),
    db.order.groupBy({
      by: ["currency"],
      where: { paidAt: { gte: since }, status: { notIn: ["CANCELLED", "REFUNDED"] } },
      _sum: { total: true },
      _count: true,
    }),
  ]);
  // Flagged orders wait under "Needs a look" until handled, not in the shipping queue.
  const flagged = new Set(attention.map((o) => o.id));
  return {
    toShip: toShip.filter((o) => !flagged.has(o.id)),
    attention,
    sales: sales.map((s) => ({ currency: s.currency as Currency, total: s._sum.total ?? 0, count: s._count })),
  };
}

export const VIEWS = {
  all: { label: "All", where: {} },
  "to-ship": { label: "To ship", where: { status: { in: TO_SHIP } } },
  shipped: { label: "Shipped", where: { status: "SHIPPED" } },
  delivered: { label: "Delivered", where: { status: "DELIVERED" } },
  unpaid: { label: "Awaiting payment", where: { status: "PENDING_PAYMENT" } },
  closed: { label: "Cancelled", where: { status: { in: ["CANCELLED", "REFUNDED"] } } },
} satisfies Record<string, { label: string; where: Prisma.OrderWhereInput }>;

export type View = keyof typeof VIEWS;
export const isView = (v: unknown): v is View => typeof v === "string" && v in VIEWS;

export async function listOrders(view: View, q: string) {
  const search: Prisma.OrderWhereInput = q
    ? {
        OR: [
          { code: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { shipFirstName: { contains: q, mode: "insensitive" } },
          { shipLastName: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const [orders, counts] = await Promise.all([
    db.order.findMany({ where: { AND: [VIEWS[view].where, search] }, select: cardSelect, orderBy: { createdAt: "desc" }, take: 100 }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const n = (s: OrderStatus[]) => counts.filter((c) => s.includes(c.status)).reduce((a, c) => a + c._count, 0);
  return {
    orders,
    counts: {
      all: counts.reduce((a, c) => a + c._count, 0),
      "to-ship": n(TO_SHIP),
      shipped: n(["SHIPPED"]),
      delivered: n(["DELIVERED"]),
      unpaid: n(["PENDING_PAYMENT"]),
      closed: n(["CANCELLED", "REFUNDED"]),
    } satisfies Record<View, number>,
  };
}

export async function getAdminOrder(code: string) {
  return db.order.findUnique({
    where: { code },
    include: {
      lines: { include: { variant: { select: { product: { select: { slug: true } } } } } },
      payments: { orderBy: { createdAt: "asc" } },
      events: { orderBy: { createdAt: "asc" } },
      promoCode: { select: { code: true } },
    },
  });
}

export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;
