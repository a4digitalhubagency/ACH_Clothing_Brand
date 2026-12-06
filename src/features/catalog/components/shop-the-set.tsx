"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { CheckIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { useCart } from "@/features/cart/cart-context";
import { Price, useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";

import type { Look, Product } from "../types";

const EASE = [0.16, 1, 0.3, 1] as const;

type Piece = Look["pieces"][number] & { product: Product };

/**
 * "Shop the set": the look on a stage with a pin on each piece. Opening it
 * (a pin, or the button) slides the stage aside and brings in the list of
 * pieces, each with its own size, so the whole outfit goes in the bag at once.
 * With several looks, arrows, the numbered bar and swiping move between them;
 * the panel stays open so you can compare sets.
 */
export function ShopTheSet({
  looks,
  products,
  tone = "dark",
  heading = "Shop the set",
}: {
  looks: Look[];
  products: Product[];
  tone?: "dark" | "light";
  heading?: string;
}) {
  const reduce = useReducedMotion();
  const { add, open: openBag } = useCart();
  const { currency, format } = useCurrency();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const titleId = useId();

  const look = looks[index];
  const many = looks.length > 1;
  const go = (d: 1 | -1, to?: number) => {
    setDir(d);
    setIndex(to ?? (index + d + looks.length) % looks.length);
    setActive(null);
    setMissing([]);
  };
  const lookPieces = (l: Look) =>
    l.pieces.flatMap((p) => {
      const product = products.find((x) => x.slug === p.slug);
      return product ? [{ ...p, product }] : [];
    });

  const pieces: Piece[] = lookPieces(look);
  const isIn = (slug: string) => included[slug] ?? true;
  const chosen = pieces.filter((p) => isIn(p.slug));
  const total = chosen.reduce((sum, p) => sum + p.product.price[currency], 0);
  const dark = tone === "dark";

  const showPiece = (slug: string) => {
    setActive(slug);
    setOpen(true);
  };

  const addSet = () => {
    const unsized = chosen.filter((p) => !sizes[p.slug]).map((p) => p.slug);
    if (unsized.length) {
      setMissing(unsized);
      return;
    }
    for (const p of chosen) {
      const v = p.product.variants.find((x) => x.size === sizes[p.slug]);
      if (v) add({ sku: v.sku, slug: p.slug, size: v.size, qty: 1 });
    }
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      openBag();
    }, 700);
  };

  return (
    <section
      aria-labelledby={titleId}
      data-set
      className={cn(
        "relative overflow-hidden py-24 lg:py-32",
        dark ? "bg-ink text-sand" : "bg-sand text-ink",
      )}
    >
      <div className="container-page">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className={cn("eyebrow", dark ? "text-mist" : "text-stone")}>
              {heading}
              {many &&
                ` · Look ${String(index + 1).padStart(2, "0")} / ${String(looks.length).padStart(2, "0")}`}
            </p>
            <h2
              id={titleId}
              className="display mt-4 overflow-hidden text-[clamp(44px,6vw,92px)]"
            >
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.span
                  key={look.slug}
                  custom={dir}
                  className="block"
                  initial={reduce ? { opacity: 0 } : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  {look.title}
                </motion.span>
              </AnimatePresence>
            </h2>
          </div>
          <p
            className={cn(
              "max-w-[340px] text-[15px] leading-relaxed",
              dark ? "text-mist" : "text-stone",
            )}
          >
            Tap a pin to see the piece. Pick a size for each and the whole set
            goes in your bag together.
          </p>
        </div>

        <LayoutGroup>
          <div
            className={cn(
              "flex flex-col gap-10 lg:flex-row lg:items-start",
              open ? "lg:justify-between" : "lg:justify-center",
            )}
          >
            {/* Stage */}
            <motion.div
              layout={!reduce}
              transition={{ duration: 0.9, ease: EASE }}
              className="mx-auto flex w-full max-w-[540px] flex-col items-center gap-8 lg:mx-0"
            >
              <div className="relative aspect-[4/5] w-full">
                <div
                  className={cn(
                    "absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,var(--tw-gradient-stops))]",
                    dark
                      ? "from-ink-3 via-ink-2 to-ink"
                      : "from-sand-2 via-sand-2 to-sand",
                  )}
                />
                {/* Neighbouring looks wait, out of focus, at the sides (the runway lineup). */}
                {many && !open && (
                  <>
                    <Ghost
                      look={looks[(index - 1 + looks.length) % looks.length]}
                      pieces={lookPieces}
                      side="left"
                      onClick={() => go(-1)}
                    />
                    <Ghost
                      look={looks[(index + 1) % looks.length]}
                      pieces={lookPieces}
                      side="right"
                      onClick={() => go(1)}
                    />
                  </>
                )}
                <AnimatePresence initial={false} custom={dir} mode="popLayout">
                  <motion.div
                    key={look.slug}
                    custom={dir}
                    variants={reduce ? FADE : SLIDE}
                    initial="enter"
                    animate="centre"
                    exit="exit"
                    transition={{ duration: 0.75, ease: EASE }}
                    className="absolute inset-0 touch-pan-y"
                    drag={many && !reduce ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.22}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -60 || info.velocity.x < -400) go(1);
                      else if (info.offset.x > 60 || info.velocity.x > 400)
                        go(-1);
                    }}
                  >
                    {look.image ? (
                      <Image
                        src={look.image.src}
                        alt={look.image.alt}
                        fill
                        sizes="(min-width: 1024px) 540px, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      pieces.map((p) => (
                        <motion.div
                          key={p.slug}
                          className="absolute aspect-[4/5]"
                          style={{
                            left: `${p.frame.left}%`,
                            top: `${p.frame.top}%`,
                            width: `${p.frame.width}%`,
                            zIndex: active === p.slug ? 5 : p.frame.z,
                          }}
                          animate={{
                            opacity: active && active !== p.slug ? 0.35 : 1,
                            scale: active === p.slug ? 1.03 : 1,
                            filter:
                              active && active !== p.slug
                                ? "blur(2px)"
                                : "blur(0px)",
                          }}
                          transition={{ duration: 0.6, ease: EASE }}
                        >
                          <Image
                            src={p.product.images[0].src}
                            alt={p.product.images[0].alt}
                            fill
                            sizes="(min-width: 1024px) 340px, 60vw"
                            draggable={false}
                      className="select-none object-contain drop-shadow-[0_26px_30px_rgb(0_0_0/0.35)]"
                          />
                        </motion.div>
                      ))
                    )}

                    {pieces.map((p, i) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => showPiece(p.slug)}
                        onMouseEnter={() => open && setActive(p.slug)}
                        aria-label={`Show ${p.product.name}`}
                        className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${p.pin.x}%`, top: `${p.pin.y}%` }}
                      >
                        <span
                          className="absolute inset-0 rounded-full bg-sand/50 motion-safe:animate-pin-ping"
                          style={{ animationDelay: `${i * 0.6}s` }}
                        />
                        <span
                          className={cn(
                            "relative grid size-9 place-items-center rounded-full border shadow-[0_6px_20px_rgb(0_0_0/0.3)] transition-[transform,background-color] duration-300 group-hover:scale-110",
                            active === p.slug
                              ? "border-ink bg-ink text-sand"
                              : "border-ink/10 bg-sand text-ink",
                          )}
                        >
                          <PlusIcon
                            className={cn(
                              "size-4 transition-transform duration-300",
                              active === p.slug && "rotate-45",
                            )}
                          />
                        </span>
                        {/* Label on hover, pointer devices */}
                        <span className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 hidden -translate-y-1/2 whitespace-nowrap bg-sand px-3 py-2 text-left text-[12px] text-ink opacity-0 shadow-lg transition-opacity duration-300 group-hover:opacity-100 [@media(hover:hover)]:block">
                          {p.product.name}
                          <Price
                            price={p.product.price}
                            className="ml-3 font-mono text-stone"
                          />
                        </span>
                      </button>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
              {!open && (
                <Button
                  variant={dark ? "light" : "solid"}
                  onClick={() => setOpen(true)}
                >
                  Shop this set <ArrowRight />
                </Button>
              )}
            </motion.div>

            {/* Panel */}
            <AnimatePresence>
              {open && (
                <motion.aside
                  key="panel"
                  aria-label="In this set"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: 60 }}
                  transition={{
                    duration: 0.7,
                    ease: EASE,
                    delay: reduce ? 0 : 0.15,
                  }}
                  className={cn(
                    "w-full shrink-0 border p-6 lg:w-[440px] lg:p-8",
                    dark
                      ? "border-sand/10 bg-ink-2"
                      : "border-ink/10 bg-sand-2",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <p className="eyebrow text-[10px]">In this set</p>
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "font-mono text-[11px]",
                          dark ? "text-mist" : "text-stone",
                        )}
                      >
                        {String(pieces.length).padStart(2, "0")} pieces
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          setActive(null);
                        }}
                        aria-label="Close set"
                        className="-mr-2 grid size-9 place-items-center"
                      >
                        <CloseIcon />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={look.slug}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.3, ease: EASE }}
                    >
                      <ul className="mt-6">
                        {pieces.map((p) => {
                          const on = isIn(p.slug);
                          const isMissing =
                            missing.includes(p.slug) && !sizes[p.slug];
                          return (
                            <li
                              key={p.slug}
                              onMouseEnter={() => setActive(p.slug)}
                              className={cn(
                                "border-t py-5 transition-opacity duration-300",
                                dark ? "border-sand/10" : "border-ink/10",
                                !on && "opacity-45",
                              )}
                            >
                              <div className="flex gap-4">
                                <Link
                                  href={`/products/${p.slug}`}
                                  className={cn(
                                    "relative aspect-[4/5] w-20 shrink-0",
                                    dark ? "bg-ink-3" : "bg-sand",
                                  )}
                                >
                                  <Image
                                    src={p.product.images[0].src}
                                    alt=""
                                    fill
                                    sizes="80px"
                                    className="object-contain p-1.5"
                                  />
                                </Link>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <Link
                                        href={`/products/${p.slug}`}
                                        className="text-[15px] font-medium hover:underline hover:underline-offset-4"
                                      >
                                        {p.product.name}
                                      </Link>
                                      <p
                                        className={cn(
                                          "mt-1 text-[12px]",
                                          dark ? "text-mist" : "text-stone",
                                        )}
                                      >
                                        {p.product.tagline}
                                      </p>
                                    </div>
                                    <Price
                                      price={p.product.price}
                                      className="font-mono text-[13px]"
                                    />
                                  </div>
                                  <label
                                    className={cn(
                                      "mt-3 inline-flex cursor-pointer items-center gap-2 text-[12px]",
                                      dark ? "text-mist" : "text-stone",
                                    )}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={on}
                                      onChange={(e) =>
                                        setIncluded((s) => ({
                                          ...s,
                                          [p.slug]: e.target.checked,
                                        }))
                                      }
                                      className="size-3.5 accent-verdigris"
                                    />
                                    Include in set
                                  </label>
                                </div>
                              </div>

                              <fieldset disabled={!on} className="mt-4">
                                <legend className="sr-only">
                                  Size for {p.product.name}
                                </legend>
                                <motion.div
                                  animate={
                                    isMissing && !reduce
                                      ? { x: [0, -6, 6, -4, 4, 0] }
                                      : { x: 0 }
                                  }
                                  transition={{ duration: 0.45 }}
                                  className="grid grid-cols-5 gap-1.5"
                                >
                                  {p.product.variants.map((v) => {
                                    const selected = sizes[p.slug] === v.size;
                                    return (
                                      <label key={v.sku} className="relative">
                                        <input
                                          type="radio"
                                          name={`set-${look.slug}-${p.slug}`}
                                          value={v.size}
                                          checked={selected}
                                          disabled={v.stock === 0}
                                          onChange={() =>
                                            setSizes((s) => ({
                                              ...s,
                                              [p.slug]: v.size,
                                            }))
                                          }
                                          className="peer sr-only"
                                        />
                                        <span
                                          className={cn(
                                            "grid h-9 cursor-pointer place-items-center border text-[12px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-not-allowed peer-disabled:line-through peer-disabled:opacity-35",
                                            dark
                                              ? "border-sand/15 hover:border-sand peer-checked:border-sand peer-checked:bg-sand peer-checked:text-ink"
                                              : "border-ink/15 hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-sand",
                                            isMissing && "border-danger",
                                          )}
                                        >
                                          {v.size}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </motion.div>
                                {isMissing && (
                                  <p
                                    role="alert"
                                    className="mt-2 text-[12px] text-[#e08a80]"
                                  >
                                    Choose a size for the{" "}
                                    {p.product.name
                                      .split(" ")
                                      .pop()
                                      ?.toLowerCase()}
                                    .
                                  </p>
                                )}
                              </fieldset>
                            </li>
                          );
                        })}
                      </ul>

                      <div
                        className={cn(
                          "border-t pt-5",
                          dark ? "border-sand/10" : "border-ink/10",
                        )}
                      >
                        <div className="flex items-baseline justify-between">
                          <span className="text-[14px]">
                            {chosen.length === pieces.length
                              ? "The full set"
                              : `${chosen.length} of ${pieces.length} pieces`}
                          </span>
                          <span className="font-mono text-[16px]">
                            {format(total)}
                          </span>
                        </div>
                        <Button
                          variant={dark ? "light" : "solid"}
                          size="lg"
                          className="mt-5 w-full"
                          disabled={chosen.length === 0 || added}
                          onClick={addSet}
                        >
                          {added ? (
                            <>
                              <CheckIcon /> Added
                            </>
                          ) : chosen.length === pieces.length ? (
                            <>
                              Add the set to bag <ArrowRight />
                            </>
                          ) : (
                            <>
                              Add {chosen.length}{" "}
                              {chosen.length === 1 ? "piece" : "pieces"} to bag{" "}
                              <ArrowRight />
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        </LayoutGroup>

        {many && (
          <nav
            aria-label="Looks"
            className="mt-12 flex items-center gap-4 lg:mt-16"
          >
            <PagerButton
              label="Previous look"
              onClick={() => go(-1)}
              dark={dark}
            >
              <ArrowRight className="rotate-180" />
            </PagerButton>
            <ol className="flex min-w-0 flex-1 items-center gap-1.5">
              {looks.map((l, i) => {
                const on = i === index;
                return (
                  <li
                    key={l.slug}
                    className={cn(
                      "min-w-0 transition-[flex-grow] duration-700 ease-out-expo",
                      on ? "grow-[6]" : "grow",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => i !== index && go(i > index ? 1 : -1, i)}
                      aria-label={`${l.title}, look ${i + 1} of ${looks.length}`}
                      aria-current={on ? "true" : undefined}
                      className="group flex w-full flex-col gap-2 py-2 text-left"
                    >
                      <span
                        className={cn(
                          "h-px w-full transition-colors",
                          on
                            ? dark
                              ? "bg-sand"
                              : "bg-ink"
                            : dark
                              ? "bg-sand/20 group-hover:bg-sand/50"
                              : "bg-ink/15 group-hover:bg-ink/40",
                        )}
                      />
                      <span
                        className={cn(
                          "eyebrow truncate text-[9px]",
                          on ? "" : "opacity-50",
                          !on && "max-sm:invisible",
                        )}
                      >
                        {String(i + 1).padStart(2, "0")}
                        {on && (
                          <span className="ml-2 max-sm:hidden">
                            {l.title.replace(/^The /, "")}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <PagerButton label="Next look" onClick={() => go(1)} dark={dark}>
              <ArrowRight />
            </PagerButton>
          </nav>
        )}
      </div>
    </section>
  );
}

const SLIDE = {
  enter: (d: number) => ({
    x: `${d * 55}%`,
    opacity: 0,
    filter: "blur(8px)",
    scale: 0.94,
  }),
  centre: { x: "0%", opacity: 1, filter: "blur(0px)", scale: 1 },
  exit: (d: number) => ({
    x: `${d * -55}%`,
    opacity: 0,
    filter: "blur(8px)",
    scale: 0.94,
  }),
};
const FADE = {
  enter: { opacity: 0 },
  centre: { opacity: 1 },
  exit: { opacity: 0 },
};

/** A neighbouring look, small and out of focus beside the stage. Desktop only. */
function Ghost({
  look,
  pieces,
  side,
  onClick,
}: {
  look: Look;
  pieces: (l: Look) => Piece[];
  side: "left" | "right";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${side === "left" ? "Previous" : "Next"} look: ${look.title}`}
      className={cn(
        "absolute top-[12%] hidden aspect-[4/5] w-[62%] opacity-30 blur-[5px] transition-[opacity,filter] duration-500 hover:opacity-55 hover:blur-[2px] lg:block",
        side === "left" ? "right-[calc(100%+2%)]" : "left-[calc(100%+2%)]",
      )}
    >
      {pieces(look).map((p) => (
        <span
          key={p.slug}
          className="absolute aspect-[4/5]"
          style={{
            left: `${p.frame.left}%`,
            top: `${p.frame.top}%`,
            width: `${p.frame.width}%`,
            zIndex: p.frame.z,
          }}
        >
          <Image
            src={p.product.images[0].src}
            alt=""
            fill
            sizes="200px"
            className="object-contain"
          />
        </span>
      ))}
    </button>
  );
}

function PagerButton({
  label,
  onClick,
  dark,
  children,
}: {
  label: string;
  onClick: () => void;
  dark: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border transition-colors",
        dark
          ? "border-sand/20 hover:border-sand hover:bg-sand hover:text-ink"
          : "border-ink/15 hover:border-ink hover:bg-ink hover:text-sand",
      )}
    >
      {children}
    </button>
  );
}
