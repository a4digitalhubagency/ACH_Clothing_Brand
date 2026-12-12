import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/lib/db";
import type { Currency } from "@/lib/money";

export const SHIPPING_TAG = "shipping";

export type ShippingOption = {
  id: string;
  name: string;
  currency: Currency;
  amount: number;
  minDays: number;
  maxDays: number;
};

/** One destination the store ships to, with its rates in every currency. */
export type Destination = { code: string; name: string; zone: string; options: ShippingOption[] };

// Markets first, the rest alphabetically. Everything else comes from the zones.
const FIRST = ["NG", "US", "CA", "GB"];

export async function getDestinations(): Promise<Destination[]> {
  "use cache";
  cacheTag(SHIPPING_TAG);
  cacheLife("hours");

  const zones = await db.shippingZone.findMany({
    include: { rates: { where: { active: true }, orderBy: { amount: "asc" } } },
  });
  const names = new Intl.DisplayNames(["en"], { type: "region" });

  const out: Destination[] = [];
  for (const z of zones) {
    if (z.rates.length === 0) continue;
    const options = z.rates.map((r) => ({ id: r.id, name: r.name, currency: r.currency, amount: r.amount, minDays: r.minDays, maxDays: r.maxDays }));
    for (const code of z.countries) out.push({ code, name: names.of(code) ?? code, zone: z.name, options });
  }

  const rank = (c: string) => (FIRST.includes(c) ? FIRST.indexOf(c) : FIRST.length);
  return out.sort((a, b) => rank(a.code) - rank(b.code) || a.name.localeCompare(b.name));
}
