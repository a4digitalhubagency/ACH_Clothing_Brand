"use client";

import { useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { CURRENCIES } from "@/lib/money";

const SYMBOL = { USD: "$", NGN: "₦" } as const;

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
      {CURRENCIES.map((c) => {
        const on = c === currency;
        return (
          <button
            key={c}
            role="radio"
            aria-checked={on}
            onClick={() => setCurrency(c)}
            className={cn(
              "h-8 px-2.5 transition-colors duration-200",
              on
                ? tone === "dark" ? "bg-ink text-sand" : "bg-sand text-ink"
                : tone === "dark" ? "text-stone hover:text-ink" : "text-mist hover:text-sand",
            )}
          >
            {c} {SYMBOL[c]}
          </button>
        );
      })}
    </div>
  );
}
