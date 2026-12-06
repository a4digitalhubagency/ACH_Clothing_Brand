"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useMemo } from "react";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { useStored } from "@/lib/use-stored";

type Snapshot = {
  code: string;
  email: string;
  name: string;
  address: string;
  lines: Array<{ name: string; size: string; qty: number; image: string; total: string }>;
  total: string;
};

// Preview: reads the snapshot the checkout left in sessionStorage.
// Production: a server page that loads the order by code for its owner.
export function OrderConfirmation({ code }: { code: string }) {
  const reduce = useReducedMotion();
  const raw = useStored("ach:last-order", "session");
  const order = useMemo(() => {
    if (!raw) return null;
    const o = JSON.parse(raw) as Snapshot;
    return o.code === code ? o : null;
  }, [raw, code]);

  return (
    <div className="grid gap-16 lg:grid-cols-[1fr_1fr] lg:items-center">
      <div className="relative mx-auto aspect-square w-[min(80vw,460px)] [perspective:1200px]">
        <motion.div
          initial={reduce ? false : { rotateY: -540, scale: 0.6, opacity: 0 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative size-full overflow-hidden rounded-full shadow-[0_60px_120px_rgb(0_0_0/0.6),0_0_0_1px_rgb(199_204_200/0.25)]"
        >
          <Image src="/brand/coin.png" alt="The ACH coin" fill sizes="460px" className="object-cover" priority />
          <span className="absolute inset-y-0 -left-1/4 w-1/2 animate-sheen bg-gradient-to-r from-transparent via-white/25 to-transparent mix-blend-overlay" />
        </motion.div>
      </div>

      <div className="flex flex-col gap-8">
        <p className="eyebrow flex items-center gap-2 text-verdigris">
          <CheckIcon className="size-4" /> Order placed
        </p>
        <div>
          <p className="eyebrow text-mist">Your strike number</p>
          <motion.p
            initial={reduce ? false : { opacity: 0, letterSpacing: "0.5em" }}
            animate={{ opacity: 1, letterSpacing: "0.12em" }}
            transition={{ delay: 1.2, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 font-mono text-[clamp(30px,4vw,52px)] font-medium"
          >
            {code}
          </motion.p>
          <p className="mt-4 max-w-md text-[15px] text-mist">
            Keep this code. It’s on its way to {order?.email ?? "your inbox"} with everything you ordered and when to expect it.
          </p>
        </div>

        {order && (
          <div className="border-t border-sand/10 pt-6">
            <ul className="flex flex-col gap-4">
              {order.lines.map((l) => (
                <li key={l.name + l.size} className="flex items-center gap-4">
                  <div className="relative aspect-[4/5] w-14 shrink-0 bg-sand-2">
                    <Image src={l.image} alt="" fill sizes="56px" className="object-contain p-1" />
                  </div>
                  <p className="flex-1 text-[14px]">
                    {l.name} <span className="text-mist">· Size {l.size} · ×{l.qty}</span>
                  </p>
                  <span className="font-mono text-[13px]">{l.total}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex justify-between border-t border-sand/10 pt-4 text-[16px] font-medium">
              <span>Total paid</span>
              <span className="font-mono">{order.total}</span>
            </div>
            <p className="mt-5 text-[13px] text-mist">
              Shipping to {order.name}, {order.address}
            </p>
          </div>
        )}

        <ButtonLink href="/shop" variant="light" size="lg" className="self-start">
          Keep shopping <ArrowRight />
        </ButtonLink>
      </div>
    </div>
  );
}
