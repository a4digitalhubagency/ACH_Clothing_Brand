import "server-only";

import { enqueue } from "@/features/email/outbox";
import { absolute, adminNewOrder, adminPaymentProblem, orderPaid } from "@/features/email/templates";
import { orderForEmail } from "@/features/orders/email-data";
import { newAccessToken } from "@/features/orders/tokens";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

import type { PaymentEvent } from "./types";

type Tx = Prisma.TransactionClient;
export type Outcome = { result: "processed" | "duplicate" | "ignored"; note?: string; stockMoved?: boolean };

/**
 * Applies one verified payment event. Webhooks arrive at least once and in
 * any order, so:
 *  - the event id is inserted first; a repeat finds it and stops,
 *  - the order row is locked, so two events for one order queue up,
 *  - the money is checked against what we asked for, not trusted,
 *  - emails are queued in the same transaction, so they go out exactly
 *    when the change commits, and never for a change that rolled back.
 * Fulfilment happens here only, never on the buyer's redirect back.
 */
export async function processPaymentEvent(provider: string, event: PaymentEvent, payload: Prisma.InputJsonValue): Promise<Outcome> {
  return db.$transaction(
    async (tx) => {
      const fresh = await tx.webhookEvent.createMany({
        data: [{ provider, eventId: event.id, type: event.type, payload }],
        skipDuplicates: true,
      });
      if (fresh.count === 0) return { result: "duplicate" };

      const done = (outcome: Outcome) =>
        tx.webhookEvent
          .update({ where: { provider_eventId: { provider, eventId: event.id } }, data: { processedAt: new Date(), error: outcome.note ?? null } })
          .then(() => outcome);

      const payment = await tx.payment.findUnique({ where: { provider_providerRef: { provider, providerRef: event.ref } } });
      if (!payment) return done({ result: "ignored", note: "No payment with this reference." });

      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${payment.orderId} FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId }, include: { lines: true } });

      if (event.type !== "payment.succeeded") {
        if (payment.status === "PENDING") {
          await tx.payment.update({ where: { id: payment.id }, data: { status: event.type === "payment.failed" ? "FAILED" : "EXPIRED" } });
          await tx.orderEvent.create({ data: { orderId: order.id, type: "payment_failed", note: event.type } });
        }
        return done({ result: "processed" });
      }

      if (payment.status === "SUCCEEDED") return done({ result: "ignored", note: "Payment already succeeded." });
      await tx.payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED" } });

      const flag = async (problem: string) => {
        await tx.orderEvent.create({ data: { orderId: order.id, type: "needs_attention", note: problem } });
        if (env.ADMIN_NOTIFICATION_EMAIL) {
          await enqueue(tx, `problem:${event.id}`, "admin-payment-problem", env.ADMIN_NOTIFICATION_EMAIL, adminPaymentProblem(order.code, problem));
        }
        return done({ result: "processed", note: problem });
      };

      if (event.amount !== payment.amount || event.currency !== payment.currency) {
        return flag(`Paid ${event.currency} ${event.amount / 100} but the order expected ${payment.currency} ${payment.amount / 100}. Not marked as paid; check and refund or settle.`);
      }

      let stockMoved = false;
      if (order.status === "PENDING_PAYMENT") {
        await tx.stockReservation.updateMany({ where: { orderId: order.id, releasedAt: null, convertedAt: null }, data: { convertedAt: new Date() } });
      } else if (order.status === "CANCELLED") {
        // Paid after the hold ran out. Keep the sale if the stock is still there.
        const ok = await reclaimStock(tx, order.lines);
        if (!ok) return flag("Payment arrived after the hold expired and a piece has since sold. Refund the buyer, or restock and fulfil.");
        stockMoved = true;
        await tx.orderEvent.create({ data: { orderId: order.id, type: "paid_late", note: "Paid after the hold expired; stock was still available." } });
      } else {
        return flag(`A second payment succeeded for an order that is already ${order.status.toLowerCase()}. Refund the duplicate.`);
      }

      const { token, hash } = newAccessToken();
      const paid = await tx.order.update({
        where: { id: order.id },
        data: { status: "PAID", paidAt: new Date(), linkTokenHash: hash },
        include: { lines: true },
      });
      await tx.orderEvent.create({ data: { orderId: order.id, type: "paid", note: `${provider} ${event.ref}` } });
      // Real sales drive "Most popular" and best sellers.
      for (const l of paid.lines) {
        if (l.variantId) await tx.product.updateMany({ where: { variants: { some: { id: l.variantId } } }, data: { popularity: { increment: l.quantity } } });
      }

      const data = orderForEmail(paid);
      const link = absolute(`/order/${paid.code}/open?k=${token}`);
      await enqueue(tx, `order-paid:${paid.code}`, "order-paid", paid.email, orderPaid(data, link));
      if (env.ADMIN_NOTIFICATION_EMAIL) {
        await enqueue(tx, `admin-new-order:${paid.code}`, "admin-new-order", env.ADMIN_NOTIFICATION_EMAIL, adminNewOrder(data), paid.email);
      }
      return done({ result: "processed", stockMoved });
    },
    { timeout: 15_000 },
  );
}

/** Takes the order's stock again, all or nothing. Variant rows are locked in id order to avoid deadlocks. */
async function reclaimStock(tx: Tx, lines: Array<{ variantId: string | null; quantity: number }>) {
  const want = new Map<string, number>();
  for (const l of lines) {
    if (!l.variantId) return false;
    want.set(l.variantId, (want.get(l.variantId) ?? 0) + l.quantity);
  }
  const ids = [...want.keys()].sort();
  const rows = await tx.$queryRaw<Array<{ id: string; stock: number }>>`
    SELECT id, stock FROM "Variant" WHERE id = ANY(${ids}) ORDER BY id FOR UPDATE`;
  if (rows.length !== ids.length || rows.some((r) => r.stock < want.get(r.id)!)) return false;
  for (const [id, qty] of want) await tx.variant.update({ where: { id }, data: { stock: { decrement: qty } } });
  return true;
}
