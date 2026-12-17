"use server";

import { z } from "zod";

import type { OrderStatus } from "@/generated/prisma/client";
import { buyLabel, getRates, labelUrl, ShippoError, shippoReady, type Label, type Rate } from "@/features/shipping/shippo";
import { db } from "@/lib/db";

import { requireAdmin } from "./auth";
import { TO_SHIP } from "./orders";

type Out<T> = { ok: true; data: T } | { ok: false; error: string };

const parcel = z.object({
  weightKg: z.coerce.number().min(0.05, "Weigh the parcel: at least 0.05 kg.").max(30, "Over 30 kg: book this one in Shippo directly."),
  lengthCm: z.coerce.number().min(1).max(200),
  widthCm: z.coerce.number().min(1).max(200),
  heightCm: z.coerce.number().min(1).max(200),
});

function failed(e: unknown): { ok: false; error: string } {
  if (e instanceof ShippoError) return { ok: false, error: e.message };
  console.error("[shippo]", e);
  return { ok: false, error: "Shippo didn’t answer. Try again in a moment." };
}

async function orderToShip(code: string) {
  const order = await db.order.findUnique({ where: { code }, include: { lines: true } });
  return order && TO_SHIP.includes(order.status) ? order : null;
}

/** What each carrier would charge for this parcel. Buys nothing. */
export async function labelRates(code: string, input: z.input<typeof parcel>): Promise<Out<Rate[]>> {
  await requireAdmin();
  if (!shippoReady()) return { ok: false, error: "Shippo isn’t set up yet." };
  const p = parcel.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const order = await orderToShip(code);
  if (!order) return { ok: false, error: "This order isn’t waiting to ship." };
  try {
    return { ok: true, data: await getRates(order, p.data) };
  } catch (e) {
    return failed(e);
  }
}

/**
 * Buys the chosen label. A second label for the same order needs `again`,
 * so a double tap or a stale tab can't pay twice without asking.
 */
export async function labelBuy(code: string, rateId: string, again = false): Promise<Out<Label> | { ok: false; error: string; already: true }> {
  await requireAdmin();
  if (!shippoReady()) return { ok: false, error: "Shippo isn’t set up yet." };
  if (!/^[\w-]{6,64}$/.test(rateId)) return { ok: false, error: "Pick a rate first." };

  // The order row is locked for the purchase, so two taps queue rather than both buying.
  return db.$transaction(
    async (tx) => {
      const [row] = await tx.$queryRaw<Array<{ id: string; status: string; labelId: string | null }>>`
        SELECT id, status, "labelId" FROM "Order" WHERE code = ${code} FOR UPDATE`;
      if (!row || !TO_SHIP.includes(row.status as OrderStatus)) return { ok: false as const, error: "This order isn’t waiting to ship." };
      if (row.labelId && !again) return { ok: false as const, error: "A label was already bought for this order.", already: true as const };
      try {
        const label = await buyLabel(rateId, code);
        await tx.order.update({ where: { id: row.id }, data: { labelId: label.id } });
        await tx.orderEvent.create({ data: { orderId: row.id, type: "label_bought", note: [label.carrier, label.trackingNumber].filter(Boolean).join(" · ") } });
        return { ok: true as const, data: label };
      } catch (e) {
        return failed(e);
      }
    },
    { timeout: 45_000 },
  );
}

/** Opens the order's label again; Shippo's links expire, so a fresh one each time. */
export async function labelReprint(code: string): Promise<Out<string>> {
  await requireAdmin();
  const order = await db.order.findUnique({ where: { code }, select: { labelId: true } });
  if (!order?.labelId) return { ok: false, error: "No label was bought for this order." };
  try {
    return { ok: true, data: await labelUrl(order.labelId) };
  } catch (e) {
    return failed(e);
  }
}

