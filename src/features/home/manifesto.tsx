"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

const TEXT =
  "Clothing is more than what we wear. It is an expression of identity, perspective and imagination.";

/** Words brighten one by one as the paragraph scrolls through the viewport. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = TEXT.split(" ");

  return (
    <section className="bg-verdigris-deep text-white">
      <div className="container-page flex flex-col items-center py-28 text-center lg:py-40">
        <p className="eyebrow text-[10px] text-white">ACH</p>
        <p ref={ref} className="display mt-10 max-w-[920px] text-[clamp(28px,3.4vw,52px)] leading-[1.12]">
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
