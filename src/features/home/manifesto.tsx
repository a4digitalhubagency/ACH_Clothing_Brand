"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { useRef } from "react";

const TEXT =
  "A shovel on a coin, and a sentence around it. Anything can happen to the person who keeps digging. These are clothes for that person: hard-wearing, a little loud, and finished like something you keep.";

/** Words brighten one by one as the paragraph scrolls through the viewport. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = TEXT.split(" ");

  return (
    <section className="bg-sand">
      <div className="container-page grid gap-12 py-28 lg:grid-cols-[180px_1fr] lg:py-40">
        <div className="flex items-start gap-4 lg:flex-col">
          <Image src="/brand/coin.png" alt="" width={72} height={72} className="grayscale" />
          <p className="eyebrow text-stone">Est. 22</p>
        </div>
        <p ref={ref} className="display max-w-[1100px] text-[clamp(32px,4.4vw,68px)] leading-[1.08]">
          {reduce
            ? TEXT
            : words.map((w, i) => (
                <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
                  {w}
                </Word>
              ))}
        </p>
      </div>
    </section>
  );
}

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {children}{" "}
    </motion.span>
  );
}
