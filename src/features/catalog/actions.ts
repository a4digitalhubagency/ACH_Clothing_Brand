"use server";

import { z } from "zod";

import { db } from "@/lib/db";

export type AlertResult = { ok: true } | { ok: false; error: string };

/** Puts an email on the waiting list for a sold-out size. Asking twice is fine. */
export async function requestStockAlert(raw: { email: string; sku: string }): Promise<AlertResult> {
  const email = z.email().max(200).safeParse(raw.email?.trim());
  if (!email.success) return { ok: false, error: "Enter a valid email address." };
  const variant = await db.variant.findUnique({ where: { sku: String(raw.sku).slice(0, 64) }, select: { id: true } });
  if (!variant) return { ok: false, error: "That size isn't available any more." };
  try {
    const address = email.data.toLowerCase();
    await db.stockAlert.upsert({
      where: { email_variantId: { email: address, variantId: variant.id } },
      create: { email: address, variantId: variant.id },
      update: { notifiedAt: null },
    });
    return { ok: true };
  } catch (e) {
    console.error("[stock-alert] save failed", e);
    return { ok: false, error: "Something went wrong on our side. Try again in a moment." };
  }
}
