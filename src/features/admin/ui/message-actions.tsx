"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";

import { ArrowRight, Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { DURATION, EASE } from "@/lib/motion";

import { UNDO_MS } from "../constants";
import { setHandled } from "../inbox-actions";

/**
 * Reply opens the owner's own mail app with the message quoted. We can't see
 * them send it, so once they've tapped Reply, "Mark done" becomes the main
 * action: coming back to the page, the next step is already under the thumb.
 */
export function MessageActions({ id, handled, replyHref, firstName }: { id: string; handled: boolean; replyHref: string; firstName: string }) {
  const [done, setDone] = useOptimistic(handled);
  const [pending, start] = useTransition();
  const [replied, setReplied] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const mark = (value: boolean) =>
    start(async () => {
      setDone(value);
      const r = await setHandled(id, value);
      if (!r.ok) return;
      clearTimeout(timer.current);
      if (value) {
        navigator.vibrate?.(12);
        setJustDone(true);
        timer.current = setTimeout(() => setJustDone(false), UNDO_MS);
      } else setJustDone(false);
    });

  const state = done ? (justDone ? "undo" : "done") : replied ? "replied" : "fresh";

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-sand/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto flex min-h-[76px] max-w-5xl items-center px-5 py-3 sm:px-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={state}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: DURATION.quick, ease: EASE }}
            className="relative flex w-full items-center justify-between gap-3"
            role={state === "undo" ? "status" : undefined}
          >
            {state === "fresh" && (
              <>
                <button type="button" onClick={() => mark(true)} disabled={pending} className="min-h-12 shrink-0 px-1 text-[14px] text-stone underline underline-offset-4 hover:text-ink">
                  Mark done
                </button>
                <a href={replyHref} onClick={() => setReplied(true)} className={buttonClass("solid", "lg", "flex-1 justify-between sm:max-w-80")}>
                  Reply to {firstName} <ArrowRight />
                </a>
              </>
            )}
            {state === "replied" && (
              <>
                <a href={replyHref} className="min-h-12 shrink-0 content-center px-1 text-[14px] text-stone underline underline-offset-4 hover:text-ink">
                  Reply again
                </a>
                <Button size="lg" onClick={() => mark(true)} disabled={pending} className="flex-1 justify-between sm:max-w-80">
                  Replied? Mark done <ArrowRight />
                </Button>
              </>
            )}
            {state === "undo" && (
              <>
                <motion.span
                  aria-hidden
                  className="absolute -top-3 left-0 right-0 h-0.5 origin-left bg-ink"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: UNDO_MS / 1000, ease: "linear" }}
                />
                <p className="flex items-center gap-2.5 text-[15px] font-medium">
                  <span className="size-2 rounded-full bg-verdigris-deep" aria-hidden /> Marked done
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => mark(false)} disabled={pending}>
                    Undo
                  </Button>
                  <ButtonLink href="/admin/inbox">Inbox</ButtonLink>
                </div>
              </>
            )}
            {state === "done" && (
              <>
                <p className="flex items-center gap-2.5 text-[14px] text-stone">
                  <span className="size-2 rounded-full bg-stone/40" aria-hidden /> Done
                </p>
                <button type="button" onClick={() => mark(false)} disabled={pending} className="min-h-12 text-[14px] underline underline-offset-4">
                  Move back to inbox
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
