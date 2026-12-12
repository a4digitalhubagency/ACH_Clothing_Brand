"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { cn } from "@/lib/cn";
import { DURATION, EASE, SPRING } from "@/lib/motion";

import { LOW_STOCK as LOW } from "../constants";
import type { StockProduct, StockSize } from "../stock";
import { saveStock } from "../stock-actions";

export function StockBoard({ products }: { products: StockProduct[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const product = products.find((p) => p.id === open) ?? null;

  return (
    <>
      <ul className="divide-y divide-ink/10 border-t border-ink/10">
        {products.map((p, i) => (
          <motion.li
            key={p.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.04, duration: DURATION.base, ease: EASE }}
          >
            <button type="button" onClick={() => setOpen(p.id)} className="flex w-full gap-4 py-4 text-left transition-colors active:bg-sand-2/60">
              <div className="relative h-[70px] w-14 shrink-0 bg-sand-2">
                {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-contain p-1" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[15px] font-medium">{p.name}</p>
                  {p.draft && <span className="eyebrow shrink-0 text-[10px] text-stone">Draft</span>}
                </div>
                <p className="text-[13px] text-stone">{p.colour}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {p.sizes.map((s) => (
                    <SizeCell key={s.id} s={s} />
                  ))}
                </div>
              </div>
            </button>
          </motion.li>
        ))}
      </ul>

      <StockEditor
        product={product}
        onClose={() => setOpen(null)}
        onSaved={(emailed) => {
          setOpen(null);
          navigator.vibrate?.(12);
          setToast(emailed ? `Saved. ${emailed} ${emailed === 1 ? "person was" : "people were"} told it’s back.` : "Saved. The store shows it now.");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setToast(null), 3200);
        }}
      />

      <AnimatePresence>
        {toast && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: DURATION.quick, ease: EASE }}
            className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex items-center gap-2.5 bg-ink px-4 py-3.5 text-[14px] text-sand sm:inset-x-auto sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2"
          >
            <span className="size-2 rounded-full bg-verdigris" aria-hidden />
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}

/** One size at a glance: the count, whether it's low or gone, and who's waiting. */
function SizeCell({ s }: { s: StockSize }) {
  const out = s.stock === 0;
  const low = !out && s.stock <= LOW;
  return (
    <span
      className={cn(
        "relative flex h-11 min-w-11 flex-col items-center justify-center border px-1.5",
        out ? "border-ink/10 bg-[repeating-linear-gradient(135deg,transparent_0_5px,rgb(12_19_17/0.05)_5px_6px)] text-stone" : "border-ink/15",
      )}
      aria-label={`${s.size}: ${s.stock} in stock${s.waiting ? `, ${s.waiting} waiting` : ""}`}
    >
      <span className="text-[10px] leading-none text-stone">{s.size}</span>
      <span className={cn("mt-1 font-mono text-[14px] font-medium leading-none", low && "text-attention-deep")}>{s.stock}</span>
      {low && <span className="absolute inset-x-1.5 bottom-0 h-0.5 bg-attention" aria-hidden />}
      {s.waiting > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-verdigris-deep px-1 font-mono text-[10px] text-sand">
          {s.waiting}
        </span>
      )}
    </span>
  );
}

function StockEditor({ product, onClose, onSaved }: { product: StockProduct | null; onClose: () => void; onSaved: (emailed: number) => void }) {
  const open = product !== null;
  const ref = useDialog<HTMLDivElement>(open, onClose);
  const reduce = useReducedMotion();
  const [next, setNext] = useState<Record<string, number>>({});
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const [shownFor, setShownFor] = useState<string | null>(null);

  // A fresh slate each time a product opens.
  if (product && shownFor !== product.id) {
    setShownFor(product.id);
    setNext(Object.fromEntries(product.sizes.map((s) => [s.id, s.stock])));
    setError(undefined);
  }

  const sizes = product?.sizes ?? [];
  const delta = (s: StockSize) => (next[s.id] ?? s.stock) - s.stock;
  const total = sizes.reduce((a, s) => a + delta(s), 0);
  const changed = sizes.some((s) => delta(s) !== 0);
  const comingBack = sizes.filter((s) => s.stock === 0 && (next[s.id] ?? 0) > 0 && s.waiting > 0);
  const tellCount = comingBack.reduce((a, s) => a + s.waiting, 0);
  const set = (id: string, v: number) => setNext((n) => ({ ...n, [id]: Math.max(0, Math.min(9999, Math.round(v) || 0)) }));

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-title"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0 } : SPRING.snap}
            className="relative flex max-h-[92svh] w-full flex-col bg-sand pb-[env(safe-area-inset-bottom)] sm:max-w-md"
          >
            <div className="flex items-start gap-4 border-b border-ink/10 p-6 pb-5">
              <div className="relative h-[70px] w-14 shrink-0 bg-sand-2">
                {product.image && <Image src={product.image} alt="" fill sizes="56px" className="object-contain p-1" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-[10px] text-stone">Stock</p>
                <h2 id="stock-title" className="display mt-1.5 text-[28px] leading-none">
                  {product.name}
                </h2>
                <p className="mt-1 text-[13px] text-stone">{product.colour}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center text-stone hover:text-ink">
                <CloseIcon className="size-5" />
              </button>
            </div>

            <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto px-6">
              {sizes.map((s) => {
                const d = delta(s);
                const value = next[s.id] ?? s.stock;
                return (
                  <li key={s.id} className="flex items-center gap-3 py-3.5">
                    <div className="w-14 shrink-0">
                      <p className="font-mono text-[16px] font-medium">{s.size}</p>
                      <AnimatePresence initial={false}>
                        {d !== 0 && (
                          <motion.p
                            initial={{ opacity: 0, y: -3 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: DURATION.quick }}
                            className={cn("font-mono text-[12px]", d > 0 ? "text-verdigris-deep" : "text-danger")}
                          >
                            {d > 0 ? `+${d}` : d}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="min-w-0 flex-1 text-[12px] leading-snug text-stone">
                      {s.waiting > 0 && <p className="text-verdigris-deep">{s.waiting} waiting</p>}
                      {s.held > 0 && <p>{s.held} in a checkout</p>}
                    </div>
                    <div className="flex items-center border border-ink/15">
                      <button type="button" aria-label={`One fewer ${s.size}`} onClick={() => set(s.id, value - 1)} disabled={value === 0} className="grid size-12 place-items-center disabled:text-stone/40">
                        <MinusIcon className="size-4" />
                      </button>
                      <input
                        aria-label={`${s.size} in stock`}
                        inputMode="numeric"
                        value={value}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => set(s.id, Number(e.target.value.replace(/\D/g, "")))}
                        className="h-12 w-14 border-x border-ink/15 bg-sand text-center font-mono text-[17px] focus:bg-white focus:outline-none"
                      />
                      <button type="button" aria-label={`One more ${s.size}`} onClick={() => set(s.id, value + 1)} className="grid size-12 place-items-center">
                        <PlusIcon className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col gap-3 border-t border-ink/10 p-6 pt-4">
              <AnimatePresence initial={false}>
                {tellCount > 0 && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: DURATION.base, ease: EASE }}
                    className="overflow-hidden text-[13px] text-verdigris-deep"
                  >
                    Saving emails {tellCount} {tellCount === 1 ? "person" : "people"} waiting for {comingBack.map((s) => s.size).join(", ")}.
                  </motion.p>
                )}
              </AnimatePresence>
              {error && (
                <p role="alert" className="text-[13px] text-danger">
                  {error}
                </p>
              )}
              <Button
                size="lg"
                disabled={!changed || pending}
                aria-busy={pending}
                className="w-full justify-between"
                onClick={() =>
                  start(async () => {
                    const r = await saveStock(sizes.map((s) => ({ variantId: s.id, delta: delta(s) })));
                    if (r.ok) onSaved(r.emailed);
                    else setError(r.error);
                  })
                }
              >
                {pending ? "Saving…" : changed ? `Save · ${total > 0 ? "+" : ""}${total} ${Math.abs(total) === 1 ? "piece" : "pieces"}` : "No changes"}
                <ArrowRight />
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
