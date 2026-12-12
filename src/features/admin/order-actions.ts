"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { enqueue, flushAfter } from "@/features/email/outbox";
import { absolute, orderShipped } from "@/features/email/templates";
import { db } from "@/lib/db";

import { requireAdmin } from "./auth";
import { UNDO_MS } from "./constants";
import { TO_SHIP } from "./orders";

const HOLD_MS = UNDO_MS + 1_500;

type Result = { ok: true; eventId: string } | { ok: false; error: string };
const CHANGED = "This order changed since you opened it. Refresh to see the latest.";

const shipment = z.object({
  carrier: z.string().trim().min(1, "Choose the courier.").max(60),
  trackingNumber: z.string().trim().max(80).optional().transform((v) => v || null),
  trackingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v == null || /^https:\/\/\S+$/.test(v), "Tracking links start with https://"),
});

export type ShipInput = z.input<typeof shipment>;

/** Hands the order to the courier and tells the customer, after the undo window. */
export async function markShipped(code: string, input: ShipInput): Promise<Result> {
  await requireAdmin();
  const parsed = shipment.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const s = parsed.data;

  const eventId = await db.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({
      where: { code, status: { in: TO_SHIP } },
      data: { status: "SHIPPED", carrier: s.carrier, trackingNumber: s.trackingNumber, trackingUrl: s.trackingUrl, shippedAt: new Date() },
    });
    if (moved.count !== 1) return null;
    const order = await tx.order.findUniqueOrThrow({ where: { code }, include: { lines: true } });
    const event = await tx.orderEvent.create({
      data: { orderId: order.id, type: "shipped", note: [s.carrier, s.trackingNumber].filter(Boolean).join(" · ") },
    });
    const email = orderShipped(
      { code, firstName: order.shipFirstName, lines: order.lines.map((l) => ({ name: l.name, size: l.size, colour: l.colour, quantity: l.quantity, lineTotal: l.lineTotal, imageUrl: l.imageUrl })) },
      s,
      absolute(`/order/${code}`),
    );
    await enqueue(tx, `order-shipped:${event.id}`, "order-shipped", order.email, email, undefined, new Date(Date.now() + HOLD_MS));
    return event.id;
  });
  if (!eventId) return { ok: false, error: CHANGED };
  flushAfter(HOLD_MS + 250);
  refresh();
  return { ok: true, eventId };
}

/** Undo within the window: the email hasn't gone, so nobody outside knows. */
export async function undoShipped(code: string, eventId: string): Promise<Result> {
  await requireAdmin();
  const ok = await db.$transaction(async (tx) => {
    // attempts = 0 means no drain has picked it up yet.
    const held = await tx.emailOutbox.deleteMany({ where: { dedupeKey: `order-shipped:${eventId}`, status: "PENDING", attempts: 0 } });
    if (held.count !== 1) return false;
    const moved = await tx.order.updateMany({
      where: { code, status: "SHIPPED" },
      data: { status: "PAID", carrier: null, trackingNumber: null, trackingUrl: null, shippedAt: null },
    });
    if (moved.count !== 1) return false;
    const order = await tx.order.findUniqueOrThrow({ where: { code }, select: { id: true } });
    await tx.orderEvent.create({ data: { orderId: order.id, type: "ship_undone" } });
    return true;
  });
  if (!ok) return { ok: false, error: "The customer has already been emailed, so this one stays shipped." };
  refresh();
  return { ok: true, eventId };
}

export async function markDelivered(code: string): Promise<Result> {
  await requireAdmin();
  return done(await db.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({ where: { code, status: "SHIPPED" }, data: { status: "DELIVERED", deliveredAt: new Date() } });
    if (moved.count !== 1) return { ok: false as const, error: CHANGED };
    const order = await tx.order.findUniqueOrThrow({ where: { code }, select: { id: true } });
    const event = await tx.orderEvent.create({ data: { orderId: order.id, type: "delivered" } });
    return { ok: true as const, eventId: event.id };
  }));
}

export async function undoDelivered(code: string, eventId: string): Promise<Result> {
  await requireAdmin();
  return done(await db.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({ where: { code, status: "DELIVERED" }, data: { status: "SHIPPED", deliveredAt: null } });
    if (moved.count !== 1) return { ok: false as const, error: CHANGED };
    const order = await tx.order.findUniqueOrThrow({ where: { code }, select: { id: true } });
    await tx.orderEvent.deleteMany({ where: { id: eventId, orderId: order.id, type: "delivered" } });
    return { ok: true as const, eventId };
  }));
}

/** A payment problem the owner has dealt with (refunded, or agreed with the customer). */
export async function resolveAttention(code: string, note: string): Promise<Result> {
  await requireAdmin();
  const order = await db.order.findUnique({ where: { code }, select: { id: true } });
  if (!order) return { ok: false, error: CHANGED };
  const event = await db.orderEvent.create({ data: { orderId: order.id, type: "attention_resolved", note: note.trim().slice(0, 300) || null } });
  refresh();
  return { ok: true, eventId: event.id };
}

/** Successful changes re-render the page in the same response. */
function done(r: Result): Result {
  if (r.ok) refresh();
  return r;
}
