"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";

import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { useStored, writeStored } from "@/lib/use-stored";

type Line = { id: string; name: string; colour: string; size: string; quantity: number; imageUrl: string | null };

/**
 * A pick list for the packing table: big size, big quantity, tap a row as it
 * goes in the bag. Ticks live on this device only; they're a memory aid, not
 * a status, so nothing the customer sees depends on them.
 */
export function PackList({ code, lines }: { code: string; lines: Line[] }) {
  const key = `ach:pack:${code}`;
  const raw = useStored(key);
  const packed = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  const done = lines.every((l) => packed.has(l.id));

  const toggle = (id: string) => {
    const next = new Set(packed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    writeStored(key, JSON.stringify([...next]));
  };

  return (
    <div>
      <ul className="flex flex-col gap-2">
        {lines.map((l) => {
          const on = packed.has(l.id);
          return (
            <li key={l.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(l.id)}
                className={cn(
                  "flex w-full items-center gap-4 border p-2 pr-4 text-left transition-colors duration-300",
                  on ? "border-ink/10 bg-sand-2/50" : "border-ink/15 bg-sand hover:border-ink/40",
                )}
              >
                <div className={cn("relative h-[100px] w-20 shrink-0 bg-sand-2 transition-opacity duration-300", on && "opacity-40")}>
                  {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="80px" className="object-contain p-1" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[15px] leading-snug transition-colors", on && "text-stone")}>{l.name}</p>
                  <p className="mt-0.5 text-[13px] text-stone">{l.colour}</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="flex h-8 min-w-8 items-center justify-center bg-chocolate px-2 font-mono text-[14px] font-medium text-sand">{l.size}</span>
                    <span className="font-mono text-[14px]">× {l.quantity}</span>
                  </div>
                </div>
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                    on ? "border-verdigris-deep bg-verdigris-deep text-sand" : "border-ink/25",
                  )}
                  aria-hidden
                >
                  <AnimatePresence>
                    {on && (
                      <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={SPRING.land}>
                        <CheckIcon className="size-4" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <AnimatePresence initial={false}>
        {done && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: DURATION.base, ease: EASE }}
            className="overflow-hidden text-[13px] text-verdigris-deep"
          >
            <span className="block pt-3">All packed. Ready to hand to the courier.</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
