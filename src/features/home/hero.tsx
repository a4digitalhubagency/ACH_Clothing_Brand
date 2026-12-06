"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import { RevealWords } from "@/components/ui/reveal";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  // The coin turns on its vertical axis and drifts up as you scroll away.
  const rotateY = useTransform(progress, [0, 1], [0, 160]);
  const y = useTransform(progress, [0, 1], [0, -120]);
  const shade = useTransform(progress, [0, 0.5, 1], [0, 0.35, 0.7]);
  const copyY = useTransform(progress, [0, 1], [0, 80]);
  const copyOpacity = useTransform(progress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink text-sand">
      {/* Light: a verdigris glow behind the coin and a faint grain over everything */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_72%_46%,rgb(127_176_154/0.16),transparent_70%),radial-gradient(40%_40%_at_20%_100%,rgb(199_204_200/0.06),transparent_70%)]" />
      <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-[0.08] mix-blend-overlay" />

      <div className="container-page grid flex-1 items-center gap-8 pb-16 pt-24 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:pb-24">
        <motion.div style={reduce ? undefined : { y: copyY, opacity: copyOpacity }} className="order-2 flex flex-col gap-7 lg:order-1 lg:gap-8">
          <motion.p
            className="eyebrow text-mist"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 1 }}
          >
            Drop 001 · The Cactus Issue
          </motion.p>
          <h1 className="display text-[clamp(64px,10.5vw,168px)] leading-[0.86]">
            <RevealWords text="Anything" delay={0.15} />
            <br />
            <RevealWords text="can happen." delay={0.3} className="italic text-silver" />
          </h1>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-8"
          >
            <p className="max-w-[420px] text-[17px] leading-relaxed text-mist">
              Utility pieces built for the work and cut to be seen. Struck in small runs, like the coin they carry.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/shop" variant="light" size="lg">
                Shop the drop <ArrowRight />
              </ButtonLink>
              <ButtonLink href="/shop/clothing" variant="ghost-light" size="lg">
                Explore the collection
              </ButtonLink>
            </div>
          </motion.div>
        </motion.div>

        <div className="relative order-1 mx-auto w-[min(52vw,520px)] [perspective:1400px] lg:order-2 lg:w-[min(78vw,520px)]">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: -4 }}
            transition={{ duration: 1.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={reduce ? undefined : { rotateY, y }}
            className="relative aspect-square [transform-style:preserve-3d]"
          >
            <div className="absolute inset-0 overflow-hidden rounded-full shadow-[0_60px_120px_rgb(0_0_0/0.65),0_0_0_1px_rgb(199_204_200/0.25)]">
              <Image
                src="/brand/coin.png"
                alt="The ACH coin: a workman shouldering a shovel above the letters ACH, ringed by the words Anything Can Happen, Est. 22"
                fill
                priority
                sizes="(min-width: 1024px) 520px, 78vw"
                className="object-cover grayscale-[0.2]"
              />
              {/* Light sweeping across the metal */}
              <span className="absolute inset-y-0 -left-1/4 w-1/2 animate-sheen bg-gradient-to-r from-transparent via-white/25 to-transparent mix-blend-overlay" />
              <motion.span style={{ opacity: shade }} className="absolute inset-0 bg-ink" />
            </div>
          </motion.div>
        </div>
      </div>

      <div className="container-page flex items-end justify-between pb-8 text-mist">
        <span className="eyebrow">Est. 22</span>
        <span className="eyebrow flex items-center gap-3">
          Scroll
          <span className="relative h-10 w-px overflow-hidden bg-sand/15">
            <motion.span
              className="absolute inset-x-0 top-0 h-1/2 bg-sand"
              animate={reduce ? undefined : { y: ["-100%", "200%"] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: [0.76, 0, 0.24, 1] }}
            />
          </span>
        </span>
      </div>
    </section>
  );
}
