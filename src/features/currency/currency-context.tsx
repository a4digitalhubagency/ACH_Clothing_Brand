"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

import { readGeo, currencyForCountry } from "@/lib/geo";
import { CURRENCIES, formatMoney, type Currency, type PriceSet } from "@/lib/money";
import { useIsClient, useStored, writeStored } from "@/lib/use-stored";

// The visitor's currency: their own choice (localStorage), else their
// country's (the proxy's geo cookie), else USD.
//
// Static pages can't know it at render time, so anything priced renders every
// currency and CSS shows the one <html data-currency> names. A script in
// <head> sets that attribute before first paint, so nothing flips on load.
// useCurrency() is for client-only maths (the bag, checkout) after hydration.

const KEY = "ach:currency";

type Ctx = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (price: PriceSet | number) => string;
};

const CurrencyContext = createContext<Ctx | null>(null);

const noop = () => () => {};

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const saved = useStored(KEY);
  const geo = useSyncExternalStore(noop, readGeo, () => null);
  const currency: Currency = saved && (CURRENCIES as readonly string[]).includes(saved) ? (saved as Currency) : currencyForCountry(geo);

  useEffect(() => {
    document.documentElement.dataset.currency = currency;
  }, [currency]);

  const setCurrency = useCallback(
    (c: Currency) => {
      if (c !== currency) {
        // Marks the switch so CSS can resolve the new prices in (see globals.css).
        const root = document.documentElement;
        root.dataset.currencySwitching = "";
        window.setTimeout(() => delete root.dataset.currencySwitching, 600);
      }
      writeStored(KEY, c);
    },
    [currency],
  );

  const format = useCallback(
    (price: PriceSet | number) => formatMoney(typeof price === "number" ? price : price[currency], currency),
    [currency],
  );

  return <CurrencyContext.Provider value={{ currency, setCurrency, format }}>{children}</CurrencyContext.Provider>;
}

const SERVER_FORMAT = (price: PriceSet | number) => formatMoney(typeof price === "number" ? price : price.USD, "USD");

export function useCurrency(): Ctx {
  const ctx = useContext(CurrencyContext);
  const isClient = useIsClient();
  if (!ctx) throw new Error("useCurrency must be used inside <CurrencyProvider>");
  // Render the server's default until this component has hydrated.
  return isClient ? ctx : { ...ctx, currency: "USD", format: SERVER_FORMAT };
}

/** Renders its children for one currency only; CSS hides the rest before paint. */
export function OnlyIn({ currency, children, className }: { currency: Currency; children: React.ReactNode; className?: string }) {
  return (
    <span data-only={currency} className={className}>
      {children}
    </span>
  );
}

/** A price in whichever currency the visitor sees, with no flash on load. */
export function Price({ price, className }: { price: PriceSet; className?: string }) {
  return (
    <span className={className}>
      {CURRENCIES.map((c) => (
        <OnlyIn key={c} currency={c}>
          {formatMoney(price[c], c)}
        </OnlyIn>
      ))}
    </span>
  );
}
