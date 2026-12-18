// Canada first: it is where the business is.
export const CURRENCIES = ["CAD", "USD", "NGN"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Amount in minor units (cents / kobo) for every supported currency. */
export type PriceSet = Record<Currency, number>;

const formatters: Record<Currency, Intl.NumberFormat> = {
  // en-US so it reads "CA$", never a bare "$" that could be US dollars.
  CAD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }),
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }),
  NGN: new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }),
};

export function formatMoney(minor: number, currency: Currency) {
  return formatters[currency].format(minor / 100);
}
