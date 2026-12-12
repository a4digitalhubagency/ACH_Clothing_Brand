"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { CheckIcon, ChevronDown, TruckIcon } from "@/components/ui/icons";
import { useCart } from "@/features/cart/cart-context";
import { OnlyIn, Price, useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";

import type { Destination } from "@/features/checkout/shipping";
import { arrivalWindow } from "@/lib/delivery";
import { readGeo } from "@/lib/geo";
import { formatMoney } from "@/lib/money";
import { useIsClient } from "@/lib/use-stored";

import { DURATION, EASE } from "@/lib/motion";
import { requestStockAlert } from "../actions";
import type { Product } from "../types";

type AddState = "idle" | "added";

export function ProductPurchase({ product, destinations }: { product: Product; destinations: Destination[] }) {
  const { add, open } = useCart();
  const router = useRouter();
  const [size, setSize] = useState<string | null>(null);
  const [state, setState] = useState<AddState>("idle");
  const [nudge, setNudge] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);

  const variant = product.variants.find((v) => v.size === size);
  const soldOut = variant?.stock === 0;

  // Show the sticky mobile bar once the main buttons scroll out of view.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setCtaVisible(e.isIntersecting), { rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function addToBag(thenCheckout = false) {
    if (!variant) {
      setNudge(true);
      setTimeout(() => setNudge(false), 600);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    add({ sku: variant.sku, slug: product.slug, size: variant.size, qty: 1 });
    if (thenCheckout) {
      router.push("/checkout");
      return;
    }
    setState("added");
    open();
    setTimeout(() => setState("idle"), 2200);
  }

  const label = { idle: size ? "Add to bag" : "Select a size", added: "Added to bag" }[state];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="eyebrow text-stone">Drop 001 · {product.colour.name}</p>
        <h1 className="display mt-4 text-[clamp(44px,4.6vw,72px)]">{product.name}</h1>
        <p className="mt-5 flex items-baseline gap-3">
          <Price price={product.price} className="font-mono text-[20px]" />
          <span className="text-[12px] text-stone">
            <OnlyIn currency="USD">Charged in USD. Your bank may convert.</OnlyIn>
            <OnlyIn currency="NGN">Charged in naira.</OnlyIn>
          </span>
        </p>
      </div>

      <div className="flex items-center gap-3 text-[14px]">
        <span className="size-5 rounded-full ring-1 ring-ink/20 ring-offset-2 ring-offset-sand" style={{ background: product.colour.swatch }} />
        <span>
          Colour: <span className="font-medium">{product.colour.name}</span>
        </span>
      </div>

      <div id="size-picker">
        <div className="mb-3 flex items-center justify-between text-[14px]">
          <span>
            Size: <span className="font-medium">{size ?? "Select"}</span>
          </span>
          <a href="#size-fit" className="text-stone underline underline-offset-4 hover:text-ink">
            Size guide
          </a>
        </div>
        <motion.div
          role="radiogroup"
          aria-label="Size"
          animate={nudge ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-5 gap-2"
        >
          {product.variants.map((v) => {
            const on = v.size === size;
            const out = v.stock === 0;
            return (
              <button
                key={v.sku}
                role="radio"
                aria-checked={on}
                aria-label={out ? `${v.size}, sold out` : v.size}
                onClick={() => setSize(v.size)}
                className={cn(
                  "relative h-12 border text-[14px] transition-colors duration-200",
                  on ? "border-ink bg-ink text-sand" : "border-ink/15 hover:border-ink",
                  out && !on && "text-ink/35",
                  nudge && !size && "border-danger/60",
                )}
              >
                {v.size}
                {out && (
                  <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),currentColor_50%,transparent_calc(50%+0.5px))] opacity-40" />
                )}
              </button>
            );
          })}
        </motion.div>
        <div className="mt-3 min-h-5 text-[13px]" aria-live="polite">
          {variant && variant.stock > 0 && variant.stock <= 3 && <p className="text-verdigris-deep">Only {variant.stock} left in {variant.size}.</p>}
          {nudge && !size && <p className="text-danger">Choose a size first.</p>}
        </div>
      </div>

      <div ref={ctaRef} className="flex flex-col gap-3">
        {soldOut ? (
          <NotifyMe key={variant!.sku} sku={variant!.sku} size={variant!.size} />
        ) : (
          <>
            <Button size="lg" onClick={() => addToBag()} className={cn("w-full", state === "added" && "bg-verdigris-deep hover:bg-verdigris-deep")}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={label}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="inline-flex items-center gap-2"
                >
                  {state === "added" && <CheckIcon className="size-4" />}
                  {label}
                </motion.span>
              </AnimatePresence>
            </Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => addToBag(true)}>
              Buy now
            </Button>
          </>
        )}
        <DeliveryLine destinations={destinations} />
      </div>

      <div className="border-t border-ink/10">
        <Accordion title="Details" defaultOpen>
          <p>{product.description}</p>
        </Accordion>
        <Accordion title="Specifications">
          <dl className="divide-y divide-ink/10">
            {product.specs.map((s) => (
              <div key={s.label} className="grid grid-cols-[120px_1fr] gap-4 py-2.5">
                <dt className="eyebrow pt-0.5 text-[10px] text-stone">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </Accordion>
        <Accordion title="Size & fit" id="size-fit">
          <p>[Size chart from client: chest, length and waist per size, in cm and inches.]</p>
        </Accordion>
        <Accordion title="Shipping & returns">
          <p>[Shipping zones, delivery windows and returns policy from client.]</p>
        </Accordion>
      </div>

      {/* Sticky mobile purchase bar */}
      <AnimatePresence>
        {!ctaVisible && !soldOut && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-ink/10 bg-sand/95 px-5 py-3 backdrop-blur-sm lg:hidden"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium">{product.name}</p>
              <Price price={product.price} className="font-mono text-[13px] text-stone" />
            </div>
            <Button onClick={() => addToBag()}>
              {size ? (state === "added" ? "Added" : "Add to bag") : "Select size"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Accordion({ title, children, defaultOpen, id }: { title: string; children: React.ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details id={id} open={defaultOpen} className="group border-b border-ink/10">
      <summary className="flex h-14 cursor-pointer list-none items-center justify-between text-[15px] font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-4 transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <div className="pb-6 text-[14px] leading-relaxed text-ink/80">{children}</div>
    </details>
  );
}

function NotifyMe({ sku, size }: { sku: string; size: string }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (done)
    return (
      <motion.p
        role="status"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 bg-sand-2 p-4 text-[14px]"
      >
        <CheckIcon className="size-4 shrink-0 text-verdigris-deep" /> You’re on the list for {size}. One email when it’s back, then nothing else.
      </motion.p>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
        start(async () => {
          const res = await requestStockAlert({ email, sku });
          if (res.ok) setDone(true);
          else setError(res.error);
        });
      }}
      className="flex flex-col gap-2 bg-sand-2 p-4"
    >
      <label htmlFor="notify" className="text-[14px]">
        <span className="font-medium">{size} is sold out.</span> Get one email when it’s back.
      </label>
      <div className="flex gap-2">
        <input
          id="notify"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          aria-invalid={!!error}
          aria-describedby={error ? "notify-error" : undefined}
          onChange={() => setError("")}
          className={cn("h-12 w-full min-w-0 flex-1 border bg-sand px-3 text-[16px] focus:outline-none", error ? "border-danger" : "border-ink/15 focus:border-ink")}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Notify me"}
        </Button>
      </div>
      {error && (
        <p id="notify-error" className="text-[12px] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

/**
 * Delivery to the visitor's country, with dates: the answer to the question
 * people scroll to the bottom of a product page for. Country from their
 * location, else their currency; honest when we don't ship there. Every state
 * uses the same panel, so nothing jumps when it fills in after hydration.
 */
function DeliveryLine({ destinations }: { destinations: Destination[] }) {
  const isClient = useIsClient();
  const { currency } = useCurrency();
  const reach = "Nigeria, the US, Canada and Europe";

  let eyebrow = "Delivery";
  let headline: React.ReactNode = <span className="text-stone">Ships to {reach}</span>;
  let detail: React.ReactNode = "Dates and cost for your country at checkout.";

  if (isClient) {
    const geo = readGeo();
    const dest = destinations.find((d) => d.code === (geo ?? (currency === "NGN" ? "NG" : "US")));
    const option = dest?.options.find((o) => o.currency === currency);
    if (geo && !dest) {
      const name = new Intl.DisplayNames(["en"], { type: "region" }).of(geo) ?? geo;
      eyebrow = `Delivery to ${name}`;
      headline = <span className="text-stone">Not yet, sorry</span>;
      detail = `We ship to ${reach}.`;
    } else if (dest && option) {
      eyebrow = `Delivery to ${dest.name}`;
      headline = arrivalWindow(option.minDays, option.maxDays);
      detail = (
        <>
          {option.name} · <span className="font-mono text-ink">{formatMoney(option.amount, option.currency)}</span>
        </>
      );
    }
  }

  return (
    <div className="flex items-start gap-4 border border-ink/10 bg-sand-2/60 px-4 py-4">
      <TruckIcon className="mt-0.5 size-5 shrink-0 text-verdigris-deep" />
      <div className="min-w-0">
        <p className="eyebrow text-[10px] text-stone">{eyebrow}</p>
        <motion.p
          key={String(headline)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: DURATION.base, ease: EASE }}
          className="display mt-1.5 text-[24px] leading-none"
        >
          {headline}
        </motion.p>
        <p className="mt-2 text-[12.5px] text-stone">{detail}</p>
      </div>
    </div>
  );
}
