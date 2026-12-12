"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { CheckIcon } from "@/components/ui/icons";
import { DURATION } from "@/lib/motion";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-[12px] font-medium text-ink"
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={copied ? "y" : "n"}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: DURATION.quick }}
          className="inline-flex items-center gap-1.5"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3.5 text-verdigris-deep" /> Copied
            </>
          ) : (
            label
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
