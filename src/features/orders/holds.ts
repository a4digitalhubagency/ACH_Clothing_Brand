import "server-only";

import { enqueue } from "@/features/email/outbox";
import { backInStock } from "@/features/email/templates";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/** How long checkout holds stock while the buyer pays. */
export const HOLD_MINUTES = 30;

type Tx = Prisma.TransactionClient;

/**
 * Gives back stock from holds that expired unpaid, and cancels their orders.
 *
 * Runs from the cron route and, cheaply, at the start of every checkout, so a
 * sold-out size frees up even if the cron is daily. SKIP LOCKED lets two
 * concurrent sweeps split the work instead of queueing on each other, and the
 * whole sweep is one transaction: stock, reservations and orders move together
 * or not at all.
 */
export async function releaseExpiredHolds(limit = 200): Promise<{ released: number; cancelled: string[] }> {
  return db.$transaction(async (tx) => {
    const released = await tx.$queryRaw<Array<{ variantId: string; quantity: number; orderId: string }>>`
      WITH expired AS (
        SELECT id FROM "StockReservation"
        WHERE "releasedAt" IS NULL AND "convertedAt" IS NULL AND "expiresAt" < now()
        ORDER BY "expiresAt"
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "StockReservation" r SET "releasedAt" = now()
      FROM expired e WHERE r.id = e.id
      RETURNING r."variantId", r.quantity, r."orderId"`;

    if (released.length === 0) return { released: 0, cancelled: [] };

    const byVariant = new Map<string, number>();
    for (const r of released) byVariant.set(r.variantId, (byVariant.get(r.variantId) ?? 0) + r.quantity);
    const restocked: string[] = [];
    for (const [id, qty] of byVariant) {
      const v = await tx.variant.update({ where: { id }, data: { stock: { increment: qty } }, select: { stock: true } });
      if (v.stock - qty <= 0) restocked.push(id);
    }
    await notifyRestock(tx, restocked);

    const orderIds = [...new Set(released.map((r) => r.orderId))];
    const cancelled = await cancelUnpaid(tx, orderIds, "Payment window closed; stock released.");
    return { released: released.length, cancelled };
  });
}

/** Cancels orders still waiting on payment, returning their promo redemptions. */
async function cancelUnpaid(tx: Tx, orderIds: string[], note: string) {
  const orders = await tx.order.findMany({
    where: { id: { in: orderIds }, status: "PENDING_PAYMENT" },
    select: { id: true, code: true, promoCodeId: true },
  });
  if (orders.length === 0) return [];

  await tx.order.updateMany({ where: { id: { in: orders.map((o) => o.id) } }, data: { status: "CANCELLED" } });
  await tx.orderEvent.createMany({ data: orders.map((o) => ({ orderId: o.id, type: "cancelled", note })) });
  for (const o of orders) {
    if (o.promoCodeId) {
      await tx.promoCode.updateMany({ where: { id: o.promoCodeId, redemptions: { gt: 0 } }, data: { redemptions: { decrement: 1 } } });
    }
  }
  return orders.map((o) => o.code);
}

/**
 * Queues one "it's back" email per person waiting on a size that just came
 * back, and stamps them so nobody hears twice. Admin restocks call this too.
 */
export async function notifyRestock(tx: Tx, variantIds: string[]) {
  if (variantIds.length === 0) return;
  const alerts = await tx.stockAlert.findMany({
    where: { variantId: { in: variantIds }, notifiedAt: null, variant: { product: { status: "ACTIVE" } } },
    include: { variant: { include: { product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } } } } },
  });
  for (const a of alerts) {
    const p = a.variant.product;
    const email = backInStock({ name: p.name, size: a.variant.size, colour: p.colourName, slug: p.slug, imageUrl: p.images[0]?.url ?? null });
    await enqueue(tx, `back-in-stock:${a.id}:${Date.now()}`, "back-in-stock", a.email, email);
  }
  if (alerts.length) await tx.stockAlert.updateMany({ where: { id: { in: alerts.map((a) => a.id) } }, data: { notifiedAt: new Date() } });
}
