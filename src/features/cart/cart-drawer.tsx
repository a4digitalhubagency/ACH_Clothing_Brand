"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import { CloseIcon, MinusIcon, PlusIcon, TruckIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { useCurrency } from "@/features/currency/currency-context";

import { MAX_QTY, useCart, type CartLine } from "./cart-context";
import { EASE } from "@/lib/motion";
import { SHIPS_FROM, SHIPS_TO } from "@/lib/market";

export function CartDrawer() {
  const cart = useCart();
  const { format, currency } = useCurrency();
  const ref = useDialog<HTMLDivElement>(cart.isOpen, cart.close);
  const [removed, setRemoved] = useState<{ line: CartLine; name: string } | null>(null);

  function remove(line: CartLine, name: string) {
    cart.remove(line.sku);
    setRemoved({ line, name });
  }

  return (
    <AnimatePresence>
      {cart.isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-chocolate/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            onClick={cart.close}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bag-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-sand text-ink shadow-[-40px_0_80px_rgb(17_17_17/0.18)]"
          >
            <div className="flex h-[72px] items-center justify-between border-b border-ink/10 px-6">
              <h2 id="bag-title" className="display text-[28px]">
                Your bag <span className="font-mono text-[13px] tracking-normal text-stone">({cart.count})</span>
              </h2>
              <button onClick={cart.close} aria-label="Close bag" className="-mr-2 inline-flex size-11 items-center justify-center" data-autofocus>
                <CloseIcon />
              </button>
            </div>

            <AnimatePresence>
              {removed && (
                <motion.div
                  role="status"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-chocolate text-sand"
                >
                  <div className="flex items-center justify-between gap-4 px-6 py-3 text-[13px]">
                    <span>Removed {removed.name}.</span>
                    <button
                      className="underline underline-offset-4"
                      onClick={() => {
                        cart.restore(removed.line);
                        setRemoved(null);
                      }}
                    >
                      Undo
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {cart.lines.length === 0 ? (
              <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-6 pt-10">
                <p className="display text-[36px] leading-none">Nothing in here yet.</p>
                <p className="mt-3 text-[14px] text-stone">Pieces you add stay here on this device until you’re ready.</p>
                <p className="eyebrow mt-10 text-stone">Most wanted</p>
                <ul className="mt-4 grid grid-cols-2 gap-3">
                  {[...cart.catalog]
                    .sort((a, b) => b.popularity - a.popularity)
                    .slice(0, 2)
                    .map((p, i) => (
                      <motion.li
                        key={p.slug}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 + i * 0.06, duration: 0.6, ease: EASE }}
                      >
                        <Link href={`/products/${p.slug}`} onClick={cart.close} className="group block">
                          <div className="relative aspect-[4/5] overflow-hidden bg-sand-2">
                            <Image
                              src={p.images[0].src}
                              alt={p.images[0].alt}
                              fill
                              sizes="200px"
                              className="object-contain p-3 transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
                            />
                          </div>
                          <p className="mt-2 text-[13px] font-medium">{p.name}</p>
                          <p className="font-mono text-[12px] text-stone">{format(p.price[currency])}</p>
                        </Link>
                      </motion.li>
                    ))}
                </ul>
                <div className="min-h-8 flex-1" />
                <ButtonLink href="/shop" onClick={cart.close} size="lg" className="w-full justify-between">
                  Shop everything <ArrowRight />
                </ButtonLink>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {cart.lines.map((l) => (
                      <motion.li
                        key={l.sku}
                        layout
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
                        className="flex gap-4 py-5"
                      >
                        <Link
                          href={`/products/${l.product.slug}`}
                          onClick={cart.close}
                          className="relative aspect-[4/5] w-24 shrink-0 bg-sand-2"
                        >
                          <Image src={l.product.images[0].src} alt={l.product.name} fill sizes="96px" className="object-contain p-1" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex justify-between gap-3">
                            <Link href={`/products/${l.product.slug}`} onClick={cart.close} className="text-[15px] font-medium leading-snug hover:underline">
                              {l.product.name}
                            </Link>
                            <span className="font-mono text-[13px]">{format(l.product.price[currency] * l.qty)}</span>
                          </div>
                          <p className="mt-1 text-[13px] text-stone">
                            {l.product.colour.name} · Size {l.size}
                          </p>
                          {l.stock > 0 && l.stock <= 3 && <p className="mt-1 text-[12px] text-verdigris-deep">Only {l.stock} left</p>}
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <div className="inline-flex items-center border border-ink/15">
                              <button
                                aria-label={`Decrease quantity of ${l.product.name}`}
                                disabled={l.qty <= 1}
                                onClick={() => cart.setQty(l.sku, l.qty - 1)}
                                className="inline-flex size-9 items-center justify-center disabled:text-ink/25"
                              >
                                <MinusIcon className="size-4" />
                              </button>
                              <span className="w-8 text-center font-mono text-[13px]" aria-live="polite">
                                {l.qty}
                              </span>
                              <button
                                aria-label={`Increase quantity of ${l.product.name}`}
                                disabled={l.qty >= Math.min(l.stock, MAX_QTY)}
                                onClick={() => cart.setQty(l.sku, l.qty + 1)}
                                className="inline-flex size-9 items-center justify-center disabled:text-ink/25"
                              >
                                <PlusIcon className="size-4" />
                              </button>
                            </div>
                            <button onClick={() => remove(l, l.product.name)} className="text-[13px] text-stone underline-offset-4 hover:text-ink hover:underline">
                              Remove
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <div className="border-t border-ink/10 bg-sand-2/60 px-6 pb-6 pt-5">
                  <PromoField />
                  <dl className="mt-5 space-y-2 text-[14px]">
                    <div className="flex justify-between">
                      <dt className="text-stone">Subtotal</dt>
                      <dd className="font-mono">{format(cart.subtotal)}</dd>
                    </div>
                    {cart.promo && (
                      <div className="flex justify-between text-verdigris-deep">
                        <dt>Discount ({cart.promo.code})</dt>
                        <dd className="font-mono">−{format(cart.discount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-stone">Shipping</dt>
                      <dd className="text-stone">Calculated at checkout</dd>
                    </div>
                    <div className="flex justify-between border-t border-ink/10 pt-3 text-[16px] font-medium">
                      <dt>Total</dt>
                      <dd className="font-mono">{format(cart.total)}</dd>
                    </div>
                  </dl>
                  <ButtonLink href="/checkout" onClick={cart.close} size="lg" className="mt-5 w-full justify-between">
                    Checkout <ArrowRight />
                  </ButtonLink>
                  <p className="mt-3 flex items-center justify-center gap-2 text-[12px] text-stone">
                    <TruckIcon className="size-4" /> Ships from {SHIPS_FROM} to {SHIPS_TO}
                  </p>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function PromoField() {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");

  if (cart.promo) {
    return (
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-mono tracking-[0.1em] text-verdigris-deep">
          {cart.promo.code} · −{cart.promo.percent}%
        </span>
        <button onClick={cart.clearPromo} className="text-stone underline underline-offset-4 hover:text-ink">
          Remove code
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-[13px] text-stone underline underline-offset-4 hover:text-ink">
        Have a discount code?
      </button>
    );
  }

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const res = await cart.applyPromo(code);
    if (res.ok) setState("idle");
    else {
      setState("error");
      setError(res.error);
    }
  }

  return (
    <form onSubmit={apply} noValidate>
      <label htmlFor="promo" className="text-[13px] text-stone">
        Discount code
      </label>
      <div className={`mt-1 flex border bg-sand ${state === "error" ? "border-danger" : "border-ink/15 focus-within:border-ink"}`}>
        <input
          id="promo"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (state === "error") setState("idle");
          }}
          autoCapitalize="characters"
          aria-invalid={state === "error"}
          aria-describedby={state === "error" ? "promo-error" : undefined}
          className="h-11 min-w-0 flex-1 bg-transparent px-3 font-mono text-[16px] uppercase tracking-[0.1em] focus:outline-none"
          data-autofocus
        />
        <button type="submit" disabled={!code.trim() || state === "loading"} className="px-4 text-[13px] font-medium disabled:text-stone">
          {state === "loading" ? "Checking…" : "Apply"}
        </button>
      </div>
      {state === "error" && (
        <p id="promo-error" className="mt-1.5 text-[12px] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
