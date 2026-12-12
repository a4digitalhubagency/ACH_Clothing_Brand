"use server";

import { db } from "@/lib/db";

// Validates a promo code against the PromoCode table. The discount shown in the
// bag is a preview: checkout recomputes it on the server and records the
// redemption, so a tampered client can't grant itself a discount.
export async function checkPromo(raw: string): Promise<{ ok: true; code: string; percent: number } | { ok: false; error: string }> {
  const code = raw.trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, error: "Enter a code." };

  const now = new Date();
  const promo = await db.promoCode.findUnique({ where: { code } });
  const usable =
    promo &&
    promo.active &&
    (!promo.startsAt || promo.startsAt <= now) &&
    (!promo.endsAt || promo.endsAt > now) &&
    (promo.maxRedemptions == null || promo.redemptions < promo.maxRedemptions);

  return usable ? { ok: true, code, percent: promo.percentOff } : { ok: false, error: `${code} isn't a valid code.` };
}
