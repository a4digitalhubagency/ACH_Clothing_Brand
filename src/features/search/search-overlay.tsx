"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";

import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { useCart } from "@/features/cart/cart-context";
import type { Product } from "@/features/catalog/types";
import { Price } from "@/features/currency/currency-context";

// The catalogue is already in the browser (the bag needs it), so search is
// instant: no request, no spinner. Every word typed has to match somewhere in
// the name, tagline, colour or category.

const EASE = [0.16, 1, 0.3, 1] as const;

function matches(p: Product, words: string[]) {
  const hay = `${p.name} ${p.tagline} ${p.colour.name} ${p.category}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} />}</AnimatePresence>;
}

function Panel({ onClose }: { onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  const reduce = useReducedMotion();
  const router = useRouter();
  const { catalog } = useCart();
  const [q, setQ] = useState("");
  const query = useDeferredValue(q.trim().toLowerCase());

  const popular = useMemo(() => [...catalog].sort((a, b) => b.popularity - a.popularity).slice(0, 4), [catalog]);
  const results = useMemo(() => {
    if (!query) return [];
    const words = query.split(/\s+/);
    return catalog.filter((p) => matches(p, words)).slice(0, 8);
  }, [catalog, query]);
  const shown = query ? results : popular;

  return (
    <div className="fixed inset-0 z-50">
      <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        initial={reduce ? { opacity: 0 } : { y: "-100%" }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: "-100%" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="absolute inset-x-0 top-0 max-h-[92svh] overflow-y-auto bg-sand text-ink shadow-[0_40px_80px_rgb(12_19_17/0.2)]"
      >
        <div className="container-page pb-12 pt-6">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              // Match the live text, not the deferred render, so a fast Enter still lands.
              const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
              const first = words.length ? catalog.find((p) => matches(p, words)) : undefined;
              if (first) {
                onClose();
                router.push(`/products/${first.slug}`);
              }
            }}
            className="flex items-center gap-4 border-b border-ink/20 focus-within:border-ink"
          >
            <SearchIcon className="size-6 shrink-0 text-stone" />
            <label htmlFor="site-search" className="sr-only">
              Search the shop
            </label>
            <input
              id="site-search"
              data-autofocus
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search ACH"
              autoComplete="off"
              enterKeyHint="go"
              className="display h-20 min-w-0 flex-1 bg-transparent text-[clamp(32px,4vw,52px)] placeholder:text-ink/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <button type="button" onClick={onClose} aria-label="Close search" className="-mr-2 inline-flex size-11 items-center justify-center">
              <CloseIcon />
            </button>
          </form>

          <div className="mt-8 flex items-baseline justify-between">
            <p className="eyebrow text-stone" aria-live="polite">
              {query ? `${results.length} ${results.length === 1 ? "result" : "results"}` : "Most wanted"}
            </p>
            <Link href={query ? `/shop` : "/shop?sort=newest"} onClick={onClose} className="text-[13px] underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              {query ? "Browse everything" : "New in"}
            </Link>
          </div>

          {query && results.length === 0 ? (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16 text-center text-[15px] text-stone">
              Nothing for “{q.trim()}”. Try a colour, or a piece like “trouser” or “hoodie”.
            </motion.p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {shown.map((p, i) => (
                <motion.li
                  key={p.slug}
                  layout={!reduce}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.04, duration: 0.5, ease: EASE }}
                >
                  <Link href={`/products/${p.slug}`} onClick={onClose} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-sand-2">
                      <Image
                        src={p.images[0].src}
                        alt={p.images[0].alt}
                        fill
                        sizes="(min-width: 768px) 25vw, 50vw"
                        className="object-contain p-4 transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="mt-3 text-[14px] font-medium">{p.name}</p>
                    <p className="flex justify-between text-[13px] text-stone">
                      {p.colour.name}
                      <Price price={p.price} className="font-mono" />
                    </p>
                  </Link>
                </motion.li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>
    </div>
  );
}
