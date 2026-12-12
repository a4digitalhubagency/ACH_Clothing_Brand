"use client";

import { motion, useReducedMotion } from "motion/react";
import { Children } from "react";

import { DURATION, EASE, STAGGER } from "@/lib/motion";

/** Rows settle in one after another, quickly: a tool, not a show. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={className}>
      {Children.map(children, (child, i) => (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(i, 8) * STAGGER, duration: DURATION.base, ease: EASE }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
