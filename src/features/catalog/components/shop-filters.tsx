"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { ChevronDown, CloseIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { OnlyIn, useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { CURRENCIES, formatMoney } from "@/lib/money";

import { ALL_SIZES, SORTS } from "../queries";

type Colour = { name: string; swatch: string };

// Price ceilings shown per currency (major units).
const PRICE_BANDS = {
  USD: [150, 200, 300],
  NGN: [200000, 300000, 450000],
} as const;

/**
 * Filters live in the URL, so a filtered view can be shared or bookmarked and
 * the server renders the results. This component only edits the URL.
 */
export function ShopFilters({ colours, resultCount }: { colours: Colour[]; resultCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { currency } = useCurrency();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const sizes = params.getAll("size");
  const cols = params.getAll("colour");
  const newOnly = params.get("new") === "1";
  const max = params.get("max");
  const sort = params.get("sort") ?? "featured";
  const activeCount = sizes.length + cols.length + (newOnly ? 1 : 0) + (max ? 1 : 0);

  function update(mutate: (p: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    mutate(next);
    next.set("cur", currency);
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  const toggle = (key: string, value: string) =>
    update((p) => {
      const all = p.getAll(key);
      p.delete(key);
      (all.includes(value) ? all.filter((v) => v !== value) : [...all, value]).forEach((v) => p.append(key, v));
    });

  const panel = (
    <div className="flex flex-col gap-8 lg:flex-row lg:flex-wrap lg:items-start lg:gap-10">
      <fieldset>
        <legend className="eyebrow mb-3 text-[10px] text-stone">Size</legend>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SIZES.map((s) => (
            <Chip key={s} on={sizes.includes(s)} onClick={() => toggle("size", s)}>
              {s}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3 text-[10px] text-stone">Colour</legend>
        <div className="flex flex-wrap gap-1.5">
          {colours.map((c) => (
            <Chip key={c.name} on={cols.includes(c.name)} onClick={() => toggle("colour", c.name)}>
              <span className="size-3 rounded-full ring-1 ring-ink/20" style={{ background: c.swatch }} />
              {c.name}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3 text-[10px] text-stone">Price</legend>
        {/* One row per currency; CSS shows the visitor's before first paint. */}
        {CURRENCIES.map((cur) => (
          <OnlyIn key={cur} currency={cur} className="flex flex-wrap gap-1.5">
            {PRICE_BANDS[cur].map((b) => (
              <Chip
                key={b}
                on={max === String(b)}
                onClick={() => update((p) => (max === String(b) ? p.delete("max") : p.set("max", String(b))))}
              >
                Under {formatMoney(b * 100, cur)}
              </Chip>
            ))}
          </OnlyIn>
        ))}
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3 text-[10px] text-stone">Release</legend>
        <Chip on={newOnly} onClick={() => update((p) => (newOnly ? p.delete("new") : p.set("new", "1")))}>
          New arrivals
        </Chip>
      </fieldset>
    </div>
  );

  return (
    <div className={cn("transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <div className="sticky top-[72px] z-20 -mx-5 flex items-center justify-between gap-3 border-y border-ink/10 bg-sand/95 px-5 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:py-4 sm:backdrop-blur-none">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <button onClick={() => setSheetOpen(true)} className="inline-flex h-10 items-center gap-2 border border-ink/15 px-4 text-[13px] lg:hidden">
            <span className="sm:hidden">Filter & sort</span>
            <span className="hidden sm:inline">Filter</span>
            {activeCount > 0 && <span className="font-mono text-[11px]">({activeCount})</span>}
          </button>
          <p className="whitespace-nowrap font-mono text-[12px] text-stone" aria-live="polite">
            {resultCount} {resultCount === 1 ? "piece" : "pieces"}
          </p>
          {activeCount > 0 && (
            <button
              onClick={() => update((p) => ["size", "colour", "new", "max"].forEach((k) => p.delete(k)))}
              className="hidden text-[13px] text-stone underline underline-offset-4 hover:text-ink sm:inline"
            >
              Clear all
            </button>
          )}
        </div>
        {/* Phones sort from the sheet: one calm button instead of two mismatched controls. */}
        <label className="relative hidden items-center gap-2 text-[13px] sm:inline-flex">
          <span className="text-stone">Sort</span>
          <select
            value={sort}
            onChange={(e) => update((p) => p.set("sort", e.target.value))}
            className="h-10 w-[9.5rem] appearance-none truncate border border-ink/15 bg-transparent pl-3 pr-8 text-[16px] focus:border-ink focus:outline-none sm:w-auto sm:pr-9 sm:text-[13px]"
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 size-4" />
        </label>
      </div>

      <div className="hidden py-6 lg:block">{panel}</div>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        resultCount={resultCount}
        onClear={activeCount > 0 ? () => update((p) => ["size", "colour", "new", "max"].forEach((k) => p.delete(k))) : undefined}
      >
        <fieldset className="mb-8 sm:hidden">
          <legend className="eyebrow mb-3 text-[10px] text-stone">Sort</legend>
          <div className="flex flex-wrap gap-1.5">
            {SORTS.map((o) => (
              <Chip key={o.key} on={sort === o.key} onClick={() => update((p) => p.set("sort", o.key))}>
                {o.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        {panel}
      </FilterSheet>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 min-w-11 items-center justify-center gap-2 border px-3.5 text-[13px] transition-colors duration-200",
        on ? "border-ink bg-ink text-sand" : "border-ink/15 hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

function FilterSheet({
  open,
  onClose,
  resultCount,
  onClear,
  children,
}: {
  open: boolean;
  onClose: () => void;
  resultCount: number;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  const ref = useDialog<HTMLDivElement>(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 280, damping: 34 }}
            className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col bg-sand"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-3">
              <p className="display text-[26px]">
                <span className="sm:hidden">Filter & sort</span>
                <span className="hidden sm:inline">Filter</span>
              </p>
              {onClear && (
                <button onClick={onClear} className="ml-auto mr-3 min-h-11 text-[14px] text-stone underline underline-offset-4 hover:text-ink">
                  Clear all
                </button>
              )}
              <button onClick={onClose} aria-label="Close filters" className="-mr-2 inline-flex size-11 items-center justify-center" data-autofocus>
                <CloseIcon />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-6">{children}</div>
            <div className="border-t border-ink/10 p-5">
              <Button size="lg" className="w-full" onClick={onClose}>
                Show {resultCount} {resultCount === 1 ? "piece" : "pieces"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
