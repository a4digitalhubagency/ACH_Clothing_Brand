"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { LockIcon } from "@/components/ui/icons";
import { DURATION, EASE } from "@/lib/motion";

/** How long the hand-off holds before leaving, so it reads as a moment rather than a flash. */
const HOLD_MS = 700;

type Handoff = { url: string; amount: string; code: string };

/**
 * Leaving the store for the payment partner. Instead of the page freezing and
 * then jumping, the buyer sees where they're going and what they're paying.
 * Back from the payment page (bfcache) clears it, so the page isn't stuck.
 */
export function usePaymentHandoff() {
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setHandoff(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function go(next: Handoff) {
    setHandoff(next);
    window.setTimeout(() => window.location.assign(next.url), reduce ? 0 : HOLD_MS);
  }

  return { go, overlay: <PaymentHandoff handoff={handoff} /> };
}

function PaymentHandoff({ handoff }: { handoff: Handoff | null }) {
  const reduce = useReducedMotion();
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {handoff && (
        <motion.div
          key="handoff"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.quick, ease: EASE }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink px-8 text-center text-sand"
        >
          <div className="grain pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" aria-hidden />
          <motion.span
            initial={reduce ? false : { scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.05, duration: DURATION.base, ease: EASE }}
            className="relative grid size-16 place-items-center rounded-full border border-sand/15"
          >
            {/* One slow arc around the lock: progress without a number. */}
            {!reduce && (
              <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                <motion.circle
                  cx="32"
                  cy="32"
                  r="31.5"
                  fill="none"
                  stroke="var(--color-verdigris)"
                  strokeWidth="1"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: HOLD_MS / 1000 + 0.4, ease: EASE }}
                />
              </svg>
            )}
            <LockIcon className="size-5 text-verdigris" />
          </motion.span>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: DURATION.base, ease: EASE }}
          >
            <p className="display mt-8 text-[clamp(30px,6vw,44px)] leading-none">Taking you to secure payment</p>
            <p className="mt-4 text-[14px] text-mist">
              <span className="text-sand">{handoff.amount}</span> · your pieces stay held while you pay
            </p>
            <p className="eyebrow mt-8 font-mono text-mist/70">{handoff.code}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
