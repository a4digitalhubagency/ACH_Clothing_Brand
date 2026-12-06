"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import type { Product } from "@/features/catalog/types";
import { Price } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";

const EASE = [0.16, 1, 0.3, 1] as const;
// Spacing between garments, in garment widths. On the rack they hang a little
// apart; a long collection crowds together (down to MIN_STEP) and the rail
// slides; when one is pulled off, its neighbours step further aside.
const RACK_STEP = 1.08;
const MIN_STEP = 0.62;
const FOCUS_STEP = 1.02;
const SPRING = { type: "spring", stiffness: 210, damping: 30 } as const;

/**
 * "On the rack": the collection hangs on a rail. Hover swings a piece on its
 * hook; drag the rail (or use the arrows) to slide the hangers along; click
 * takes a piece off — it moves to the centre and grows, the rest shrink and
 * blur behind it, and Front/Back turns it on the hanger.
 */
export function Rack({ products }: { products: Product[] }) {
  const reduce = useReducedMotion();
  const n = products.length;
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<"front" | "back">("front");
  const [rackCentre, setRackCentre] = useState<number | null>(null);
  const dragged = useRef(false);
  const { itemPx, step: rackStep, minC, maxC } = useRackLayout(n);

  const clampC = (c: number) => Math.min(maxC, Math.max(minC, c));
  const restCentre = clampC(rackCentre ?? minC);
  const focus = selected !== null;
  const centre = selected ?? restCentre;
  const current = focus ? products[selected] : null;
  const overflow = maxC > minC;

  const pick = (i: number) => {
    setView("front");
    setSelected(i);
  };
  const putBack = () => {
    if (selected !== null) setRackCentre(selected);
    setSelected(null);
  };
  const step = (dir: 1 | -1) => {
    if (selected === null) return;
    pick((selected + dir + n) % n);
  };
  const slide = (by: number) => setRackCentre(clampC(Math.round(restCentre + by)));

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") putBack();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section aria-labelledby="rack-title" className="overflow-hidden bg-sand-2 py-24 lg:py-32">
      <div className="container-page mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-stone">On the rack · {String(n).padStart(2, "0")} pieces</p>
          <h2 id="rack-title" className="display mt-4 text-[clamp(44px,6vw,92px)]">
            Off the rack
          </h2>
        </div>
        <ButtonLink href="/shop?new=1" variant="link">
          Shop all new arrivals
        </ButtonLink>
      </div>

      <motion.div
        className={cn("container-page relative [--item:clamp(150px,30vw,270px)]", overflow && !focus && "cursor-grab active:cursor-grabbing")}
        style={{ touchAction: "pan-y" }}
        onPanStart={() => {
          if (!focus && overflow) dragged.current = true;
        }}
        onPan={(_, info) => {
          if (focus || !overflow) return;
          setRackCentre((c) => clampC((c ?? restCentre) - info.delta.x / (itemPx * rackStep)));
        }}
        onPanEnd={() => {
          if (focus || !overflow) return;
          setRackCentre((c) => clampC(Math.round(c ?? restCentre)));
          // Let the click that ends a drag through without picking a garment.
          setTimeout(() => (dragged.current = false), 0);
        }}
      >
        {/* The rail */}
        <div aria-hidden="true" className="absolute inset-x-[var(--gutter,24px)] top-[calc(var(--item)*0.035)] z-0">
          <div className="h-[5px] rounded-full bg-[linear-gradient(180deg,#e9ece9_0%,#a9b0ab_55%,#7d857f_100%)] shadow-[0_6px_14px_-6px_rgb(12_19_17/0.45)]" />
          <div className="absolute -top-[18px] left-0 h-[40px] w-[3px] bg-ink/70" />
          <div className="absolute -top-[18px] right-0 h-[40px] w-[3px] bg-ink/70" />
        </div>

        {/* Invisible sizer: gives the stage the height of one hanging garment plus room to grow. */}
        <div aria-hidden="true" className="invisible mx-auto w-[var(--item)] pb-[calc(var(--item)*0.22)]">
          <HangingPiece product={products[0]} view="front" />
        </div>

        <ul
          className={cn(
            "absolute inset-0",
            overflow && "[mask-image:linear-gradient(90deg,transparent,black_7%,black_93%,transparent)]",
          )}
        >
          {products.map((p, i) => {
            const offset = i - centre;
            const isCurrent = selected === i;
            const dim = focus && !isCurrent;
            return (
              <motion.li
                key={p.slug}
                className="absolute left-1/2 top-0 w-[var(--item)] origin-top"
                style={{ zIndex: isCurrent ? 40 : 30 - Math.round(Math.abs(offset)) }}
                initial={false}
                animate={{
                  x: `${offset * (focus ? FOCUS_STEP : rackStep) * 100 - 50}%`,
                  scale: isCurrent ? 1.14 : dim ? 0.74 : 1,
                  opacity: dim ? 0.38 : 1,
                  filter: dim ? "blur(5px)" : "blur(0px)",
                }}
                transition={reduce ? { duration: 0 } : { x: SPRING, default: { duration: 0.9, ease: EASE } }}
              >
                <motion.button
                  type="button"
                  onClick={() => {
                    if (dragged.current) return;
                    if (isCurrent) setView((v) => (v === "front" ? "back" : "front"));
                    else pick(i);
                  }}
                  aria-label={isCurrent ? `Turn ${p.name} around` : `Take ${p.name} off the rack`}
                  aria-pressed={isCurrent}
                  className="block w-full origin-[50%_2%] cursor-[inherit] outline-offset-8 [&:not([aria-pressed=true])]:cursor-pointer"
                  whileHover={
                    reduce || focus ? undefined : { rotate: [0, -3, 2, -1, 0.4, 0], transition: { duration: 1.6, ease: "easeOut" } }
                  }
                >
                  <HangingPiece product={p} view={isCurrent ? view : "front"} />
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </motion.div>

      {/* Details for the piece in hand */}
      <div className="container-page relative mt-6 min-h-[168px]" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {current ? (
            <motion.div
              key={current.slug}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="mx-auto flex max-w-[560px] flex-col items-center gap-4 text-center"
            >
              <p className="eyebrow text-stone">{current.tagline}</p>
              <h3 className="display text-[clamp(32px,4vw,52px)]">{current.name}</h3>
              <Price price={current.price} className="font-mono text-[15px]" />
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                <div role="radiogroup" aria-label="View" className="flex border border-ink/15">
                  {(["front", "back"] as const).map((v) => (
                    <button
                      key={v}
                      role="radio"
                      aria-checked={view === v}
                      onClick={() => setView(v)}
                      className="eyebrow h-10 px-4 text-[10px] transition-colors aria-checked:bg-ink aria-checked:text-sand"
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <ButtonLink href={`/products/${current.slug}`} size="md">
                  View details <ArrowRight />
                </ButtonLink>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <RoundButton label="Previous piece" onClick={() => step(-1)}>
                  <ArrowRight className="rotate-180" />
                </RoundButton>
                <RoundButton label="Back to the rack" onClick={putBack}>
                  <CloseIcon />
                </RoundButton>
                <RoundButton label="Next piece" onClick={() => step(1)}>
                  <ArrowRight />
                </RoundButton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-5 pt-4"
            >
              {overflow && (
                <RoundButton label="Slide the rack left" onClick={() => slide(-2)}>
                  <ArrowRight className="rotate-180" />
                </RoundButton>
              )}
              <p className="eyebrow text-center text-[10px] text-stone">
                {overflow ? "Drag the rail" : "Pick a piece off the rack"}
              </p>
              {overflow && (
                <RoundButton label="Slide the rack right" onClick={() => slide(2)}>
                  <ArrowRight />
                </RoundButton>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/** Hanger plus garment. Hook sits on the rail; the garment hangs from the hanger's shoulders or clips. */
function HangingPiece({ product, view }: { product: Product; view: "front" | "back" }) {
  const reduce = useReducedMotion();
  const img = product.images.find((i) => i.view.toLowerCase() === view) ?? product.images[0];
  const clip = product.hanger === "clip";

  return (
    <div className="relative">
      <Hanger kind={product.hanger} />
      <div className={cn("relative z-0 [perspective:900px]", clip ? "-mt-[16%]" : "-mt-[11%]")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={img.src}
            initial={reduce ? { opacity: 0 } : { rotateY: -90, opacity: 0.4 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { rotateY: 90, opacity: 0.4 }}
            transition={{ duration: 0.32, ease: "easeInOut" }}
            className="relative aspect-[4/5] drop-shadow-[0_24px_22px_rgb(12_19_17/0.22)]"
          >
            <Image src={img.src} alt={img.alt} fill draggable={false} sizes="(min-width: 1024px) 360px, 45vw" className="select-none object-contain" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Hanger({ kind }: { kind: Product["hanger"] }) {
  return (
    <svg viewBox="0 0 200 60" aria-hidden="true" className="relative z-10 block w-full overflow-visible text-ink/80">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* hook over the rail */}
        <path d="M100 26 V15 c0-4 6-6 6-10.5 a6 6 0 0 0-12 0" strokeWidth="2.2" />
        {kind === "shoulder" ? (
          <path d="M100 26 L26 50 q-9 4 0 6 H174 q9-2 0-6 Z" strokeWidth="2.6" />
        ) : (
          <>
            <path d="M100 26 L68 34 H132 Z" strokeWidth="2.2" />
            <path d="M62 34 H138" strokeWidth="3.4" />
            <path d="M70 34 v10 M130 34 v10" strokeWidth="5" />
          </>
        )}
      </g>
    </svg>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-11 place-items-center rounded-full border border-ink/15 transition-colors hover:border-ink hover:bg-ink hover:text-sand"
    >
      {children}
    </button>
  );
}

const onResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

/**
 * Garment width and spacing for the current viewport, mirroring the CSS
 * clamp on --item. Returns the rack-mode step (in garment widths) and the
 * range the rail's centre may slide over so no end of the rail shows empty.
 * The server assumes a desktop width; the client corrects after hydration.
 */
function useRackLayout(count: number) {
  const width = useSyncExternalStore(onResize, () => window.innerWidth, () => 1440);
  const itemPx = Math.min(270, Math.max(150, width * 0.3));
  const room = width - 48 - itemPx;
  const fit = count > 1 ? room / ((count - 1) * itemPx) : RACK_STEP;
  const step = Math.max(MIN_STEP, Math.min(RACK_STEP, fit));
  const visible = room / (itemPx * step) + 1;
  const half = (count - 1) / 2;
  const minC = Math.min(half, (visible - 1) / 2);
  return { itemPx, step, minC, maxC: count - 1 - minC };
}
