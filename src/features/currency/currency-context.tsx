"use client";

import { createContext, useCallback, useContext } from "react";

import { CURRENCIES, formatMoney, type Currency, type PriceSet } from "@/lib/money";
import { useIsClient, useStored, writeStored } from "@/lib/use-stored";

// Preview: the visitor's currency lives in localStorage.
// Production: defaulted from Vercel's x-vercel-ip-country header and kept in a
// cookie so server-rendered pages and checkout agree on it.

const KEY = "ach:currency";

type Ctx = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (price: PriceSet | number) => string;
};

const CurrencyContext = createContext<Ctx | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const saved = useStored(KEY);
  const currency: Currency = saved && (CURRENCIES as readonly string[]).includes(saved) ? (saved as Currency) : "USD";

  const setCurrency = useCallback((c: Currency) => writeStored(KEY, c), []);

  const format = useCallback(
    (price: PriceSet | number) =>
      formatMoney(typeof price === "number" ? price : price[currency], currency),
    [currency],
  );

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

const SERVER_FORMAT = (price: PriceSet | number) =>
  formatMoney(typeof price === "number" ? price : price.USD, "USD");

export function useCurrency(): Ctx {
  const ctx = useContext(CurrencyContext);
  const isClient = useIsClient();
  if (!ctx) throw new Error("useCurrency must be used inside <CurrencyProvider>");
  // Render the server's default until this component has hydrated.
  return isClient ? ctx : { ...ctx, currency: "USD", format: SERVER_FORMAT };
}

/** Client-side price label that follows the selected currency. */
export function Price({ price, className }: { price: PriceSet; className?: string }) {
  const { format } = useCurrency();
  return <span className={className}>{format(price)}</span>;
}
