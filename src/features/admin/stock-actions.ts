"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { db } from "@/lib/db";

import { requireAdmin } from "./auth";

const changes = z
  .array(z.object({ variantId: z.string().min(1), delta: z.number().int().min(-9999).max(9999) }))
  .min(1)
  .max(40);

export type StockResult = { ok: true } | { ok: false; error: string };

/**
 * Applies changes, not totals: "+6 in M", not "M is 8". A sale that lands
 * while the sheet is open is kept rather than overwritten.
 */
export async function saveStock(input: Array<{ variantId: string; delta: number }>): Promise<StockResult> {
  await requireAdmin();
  const parsed = changes.safeParse(input.filter((c) => c.delta !== 0));
  if (!parsed.success) return { ok: false, error: "Nothing to save." };

  const ok = await db.$transaction(async (tx) => {
    for (const { variantId, delta } of parsed.data) {
      // Never below zero, even if a sale took the last one a moment ago.
      const moved = await tx.variant.updateMany({ where: { id: variantId, stock: { gte: -delta } }, data: { stock: { increment: delta } } });
      if (moved.count !== 1) throw new Conflict();
    }
    return true;
  }).catch((e) => {
    if (e instanceof Conflict) return false;
    throw e;
  });

  if (!ok) return { ok: false, error: "Some of these sold while you were editing. Refresh and try again." };
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

class Conflict extends Error {}
