"use client";

import { useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { CURRENCIES } from "@/lib/money";

const SYMBOL = { CAD: "$", USD: "$", NGN: "₦" } as const;

// On when <html data-currency> names it (the boot script always sets it), so
// the right one is lit on first paint. Literal strings: Tailwind reads them.
const STYLE = {
  dark: {
    CAD: "text-stone hover:text-ink [html[data-currency=CAD]_&]:bg-chocolate [html[data-currency=CAD]_&]:text-sand",
    USD: "text-stone hover:text-ink [html[data-currency=USD]_&]:bg-chocolate [html[data-currency=USD]_&]:text-sand",
    NGN: "text-stone hover:text-ink [html[data-currency=NGN]_&]:bg-chocolate [html[data-currency=NGN]_&]:text-sand",
  },
  light: {
    CAD: "text-mist hover:text-sand [html[data-currency=CAD]_&]:bg-sand [html[data-currency=CAD]_&]:text-ink",
    USD: "text-mist hover:text-sand [html[data-currency=USD]_&]:bg-sand [html[data-currency=USD]_&]:text-ink",
    NGN: "text-mist hover:text-sand [html[data-currency=NGN]_&]:bg-sand [html[data-currency=NGN]_&]:text-ink",
  },
} as const;

export function CurrencySwitch({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div
      role="radiogroup"
      aria-label="Currency"
      className={cn(
        "inline-flex border font-mono text-[11px] tracking-[0.12em]",
        tone === "dark" ? "border-ink/15" : "border-sand/20",
        className,
      )}
    >
      {CURRENCIES.map((c) => (
        <button
          key={c}
          role="radio"
          aria-checked={c === currency}
          onClick={() => setCurrency(c)}
          // Active state comes from <html data-currency>, so it's right on
          // first paint, before this component has hydrated.
          className={cn("h-8 px-2.5 transition-colors duration-200", STYLE[tone][c])}
        >
          {c} {SYMBOL[c]}
        </button>
      ))}
    </div>
  );
}
