// GST/HST on orders delivered in Canada. Upscale is registered for GST/HST
// only, so it charges the federal 5% GST, or the harmonized HST where a
// province has one. Provincial sales taxes (PST, QST) need their own
// registration and are not charged. Orders shipped abroad are exports: no
// Canadian tax. Rates as of 2026 (Nova Scotia's HST fell to 14% in 2025);
// update here if a province changes its rate.
//
// Shared by checkout (the preview) and placeOrder (the amount charged), so
// what the buyer sees is what Stripe takes.

export const PROVINCES = [
  { code: "AB", name: "Alberta", rate: 5 },
  { code: "BC", name: "British Columbia", rate: 5 },
  { code: "MB", name: "Manitoba", rate: 5 },
  { code: "NB", name: "New Brunswick", rate: 15, hst: true },
  { code: "NL", name: "Newfoundland and Labrador", rate: 15, hst: true },
  { code: "NS", name: "Nova Scotia", rate: 14, hst: true },
  { code: "NT", name: "Northwest Territories", rate: 5 },
  { code: "NU", name: "Nunavut", rate: 5 },
  { code: "ON", name: "Ontario", rate: 13, hst: true },
  { code: "PE", name: "Prince Edward Island", rate: 15, hst: true },
  { code: "QC", name: "Quebec", rate: 5 },
  { code: "SK", name: "Saskatchewan", rate: 5 },
  { code: "YT", name: "Yukon", rate: 5 },
] as const;

/** A province by its code or its name, as people type it. */
export function findProvince(region: string | null | undefined) {
  const r = (region ?? "").trim().toLowerCase();
  return PROVINCES.find((p) => p.code.toLowerCase() === r || p.name.toLowerCase() === r) ?? null;
}

export type SalesTax = { label: string; amount: number };

/**
 * Tax on the taxable amount (goods after discount, plus shipping, which is
 * taxed with the goods), in minor units. Null when none applies; undefined
 * when it's Canada but the province isn't known yet.
 */
export function salesTax(country: string, region: string | null | undefined, taxable: number): SalesTax | null | undefined {
  if (country !== "CA") return null;
  const p = findProvince(region);
  if (!p) return undefined;
  return { label: `${"hst" in p ? "HST" : "GST"} ${p.rate}%`, amount: Math.round((taxable * p.rate) / 100) };
}
