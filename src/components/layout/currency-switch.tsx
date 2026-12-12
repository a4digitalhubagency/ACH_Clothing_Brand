"use client";

import { useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { CURRENCIES } from "@/lib/money";

const SYMBOL = { USD: "$", NGN: "₦" } as const;

// USD is on unless the page says NGN; NGN is on only when it does.
const STYLE = {
  dark: {
    USD: "bg-ink text-sand [html[data-currency=NGN]_&]:bg-transparent [html[data-currency=NGN]_&]:text-stone [html[data-currency=NGN]_&]:hover:text-ink",
    NGN: "text-stone hover:text-ink [html[data-currency=NGN]_&]:bg-ink [html[data-currency=NGN]_&]:text-sand",
  },
  light: {
    USD: "bg-sand text-ink [html[data-currency=NGN]_&]:bg-transparent [html[data-currency=NGN]_&]:text-mist [html[data-currency=NGN]_&]:hover:text-sand",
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
