"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { flushSoon } from "@/features/email/outbox";
import { notifyRestock } from "@/features/orders/holds";
import { db } from "@/lib/db";

import { requireAdmin } from "./auth";

const changes = z
  .array(z.object({ variantId: z.string().min(1), delta: z.number().int().min(-9999).max(9999) }))
  .min(1)
  .max(40);

export type StockResult = { ok: true; emailed: number } | { ok: false; error: string };

/**
 * Applies changes, not totals: "+6 in M", not "M is 8". A sale that lands
 * while the sheet is open is kept rather than overwritten. Sizes that come
 * back from zero email the people waiting for them.
 */
export async function saveStock(input: Array<{ variantId: string; delta: number }>): Promise<StockResult> {
  await requireAdmin();
  const parsed = changes.safeParse(input.filter((c) => c.delta !== 0));
  if (!parsed.success) return { ok: false, error: "Nothing to save." };

  const result = await db.$transaction(async (tx) => {
    const back: string[] = [];
    for (const { variantId, delta } of parsed.data) {
      // Never below zero, even if a sale took the last one a moment ago.
      const moved = await tx.variant.updateMany({ where: { id: variantId, stock: { gte: -delta } }, data: { stock: { increment: delta } } });
      if (moved.count !== 1) return null;
      const v = await tx.variant.findUniqueOrThrow({ where: { id: variantId }, select: { stock: true } });
      if (delta > 0 && v.stock - delta <= 0 && v.stock > 0) back.push(variantId);
    }
    const waiting = back.length ? await tx.stockAlert.count({ where: { variantId: { in: back }, notifiedAt: null, variant: { product: { status: "ACTIVE" } } } }) : 0;
    await notifyRestock(tx, back);
    return { emailed: waiting };
  });

  if (!result) return { ok: false, error: "Some of these sold while you were editing. Refresh and try again." };
  updateTag(CATALOG_TAG);
  if (result.emailed) flushSoon();
  refresh();
  return { ok: true, emailed: result.emailed };
}
