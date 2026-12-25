"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import type { Product } from "@/features/catalog/types";
import { EASE } from "@/lib/motion";

/**
 * The tech-pack moment: the vest's front flat with callout lines that draw
 * themselves in as the section enters the viewport.
 */
export function TechDrawing({ product }: { product: Product }) {
  const reduce = useReducedMotion();
  const front = product.images[0];

  return (
    <section className="relative overflow-hidden bg-chocolate text-sand">
      <div className="container-page grid items-center gap-6 py-16 lg:gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:py-36">
        {/* On a phone the column dissolves so the drawing sits right under the heading. */}
        <div className="max-lg:contents lg:order-2 lg:flex lg:flex-col lg:gap-8">
          <p className="eyebrow text-mist">Featured</p>
          <h2 className="display text-[clamp(44px,6vw,96px)]">
            Built to work.
            <br />
            <em className="text-silver">Made to be seen.</em>
          </h2>
          <p className="max-w-[460px] text-[16px] leading-relaxed text-mist max-lg:order-2">
            Every piece starts as a tech pack. We show you the drawing, the pocket count and the hardware, so you know
            exactly what you are buying before it reaches you.
          </p>
          <ol className="flex max-w-[520px] max-lg:order-2 flex-wrap gap-2 lg:block lg:border-t lg:border-sand/10">
            {product.callouts.map((c, i) => (
              <li key={c.label} className="flex items-center gap-2.5 rounded-full border border-sand/15 py-1 pl-1 pr-3.5 lg:gap-5 lg:rounded-none lg:border-0 lg:border-b lg:border-sand/10 lg:p-0 lg:py-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-sand/30 font-mono text-[10px] lg:size-8 lg:text-[11px]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[13px] lg:text-[15px]">{c.label}</span>
              </li>
            ))}
          </ol>
          <ButtonLink href={`/products/${product.slug}`} variant="ghost-light" size="lg" className="justify-self-start self-start max-lg:order-2">
            View the vest <ArrowRight />
          </ButtonLink>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-[320px] max-lg:order-1 sm:max-w-[560px] lg:order-1">
          {/* drafting grid */}
          <div className="absolute inset-0 bg-[linear-gradient(rgb(242_239_232/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(242_239_232/0.05)_1px,transparent_1px)] bg-[size:40px_40px]" />
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-15%" }}
            transition={{ duration: 1.2, ease: EASE }}
            className="absolute inset-0"
          >
            <Image src={front.src} alt={front.alt} fill sizes="(min-width: 1024px) 560px, 90vw" className="object-contain p-[6%]" />
          </motion.div>

          {product.callouts.map((c, i) => (
            <motion.span
              key={c.label}
              aria-hidden="true"
              className="absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-sand font-mono text-[11px] font-medium text-ink shadow-[0_0_0_6px_rgb(242_239_232/0.14)]"
              style={{ left: `${c.x}%`, top: `${c.y}%` }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, margin: "-15%" }}
              transition={{ delay: 0.7 + i * 0.18, type: "spring", stiffness: 380, damping: 18 }}
            >
              {String(i + 1).padStart(2, "0")}
            </motion.span>
          ))}
        </div>
      </div>
    </section>
  );
}
