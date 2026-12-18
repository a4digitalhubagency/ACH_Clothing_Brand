import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getToday } from "@/features/admin/orders";
import { OrderRow, RowSkeleton } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { cn } from "@/lib/cn";
import { CURRENCIES, formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today />
    </Suspense>
  );
}

const HOUR = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "America/Toronto" });
const DATE = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Toronto" });

async function Today() {
  await requireAdmin();
  const { toShip, attention, sales } = await getToday();
  const now = new Date();
  const hour = Number(HOUR.format(now));
  const greeting = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";
  const waiting = toShip.length + attention.length;

  return (
    <div className="flex flex-col gap-12">
      <header>
        <p className="eyebrow text-stone">{DATE.format(now)}</p>
        <h1 className="display mt-3 text-[clamp(44px,8vw,72px)] leading-[0.95]">{greeting}</h1>
        <p className="mt-4 text-[15px] text-stone">
          {waiting === 0 ? "Nothing is waiting on you." : `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you today.`}
        </p>
      </header>

      {/* One row per currency on a phone (naira totals run long), side by side from sm. */}
      <section aria-label="Sales today" className="grid border-y border-ink/10 sm:grid-cols-3">
        {CURRENCIES.map((c, i) => {
          const s = sales.find((x) => x.currency === c);
          return (
            <div
              key={c}
              className={cn(
                "flex items-baseline justify-between gap-4 border-ink/10 py-4 sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:py-5",
                i > 0 && "border-t sm:border-l sm:border-t-0 sm:pl-5",
                i < CURRENCIES.length - 1 && "sm:pr-5",
              )}
            >
              <div className="sm:contents">
                <p className="eyebrow text-[10px] text-stone">Sold today · {c}</p>
                <p className="mt-1 text-[12px] text-stone sm:order-last">{s ? `${s.count} ${s.count === 1 ? "order" : "orders"}` : "No orders yet"}</p>
              </div>
              <p className="font-mono text-[20px] font-medium tracking-tight sm:mt-2 sm:text-[22px]">{formatMoney(s?.total ?? 0, c)}</p>
            </div>
          );
        })}
        <Link href="/admin/sales" className="flex min-h-11 items-center justify-between border-t border-ink/10 text-[13px] font-medium sm:col-span-3">
          Sales report <span aria-hidden>→</span>
        </Link>
      </section>

      {attention.length > 0 && (
        <section>
          <SectionHead title="Needs a look" count={attention.length} tone="attention" />
          <Reveal className="divide-y divide-ink/10">
            {attention.map((o) => (
              <div key={o.id}>
                <OrderRow order={o} now={now.getTime()} />
                <p className="-mt-2 border-l-2 border-attention pb-4 pl-3 text-[13px] text-attention-deep">{o.problem}</p>
              </div>
            ))}
          </Reveal>
        </section>
      )}

      {toShip.length > 0 ? (
        <section>
          <SectionHead title="To ship" count={toShip.length} hint="Oldest first" />
          <Reveal className="divide-y divide-ink/10">
            {toShip.map((o) => {
              const days = o.paidAt ? Math.floor((now.getTime() - o.paidAt.getTime()) / 86_400_000) : 0;
              return (
                <OrderRow
                  key={o.id}
                  order={o}
                  now={now.getTime()}
                  showStatus={false}
                  hint={
                    days >= 2 ? (
                      <span className="flex items-center gap-1.5 text-attention-deep">
                        <span className="size-1.5 rounded-full bg-attention" aria-hidden /> Waiting {days} days
                      </span>
                    ) : undefined
                  }
                />
              );
            })}
          </Reveal>
        </section>
      ) : null}

      {waiting === 0 && <AllDone />}
    </div>
  );
}

function SectionHead({ title, count, hint, tone }: { title: string; count: number; hint?: string; tone?: "attention" }) {
  return (
    <div className="flex items-baseline justify-between border-b border-ink pb-3">
      <h2 className="flex items-center gap-2.5 text-[13px] font-medium uppercase tracking-[0.14em]">
        {tone === "attention" && <span className="size-2 rounded-full bg-attention" aria-hidden />}
        {title}
        <span className="font-mono text-stone">{count}</span>
      </h2>
      {hint && <span className="text-[12px] text-stone">{hint}</span>}
    </div>
  );
}

function AllDone() {
  return (
    <section className="flex flex-col items-start border-t border-ink/10 pt-10">
      <p className="display text-[34px] leading-none">Nothing to ship.</p>
      <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-stone">
        New orders appear here, and in your email, the moment they are paid.
      </p>
      <Link href="/admin/orders" className="mt-6 inline-flex min-h-11 items-center text-[14px] font-medium underline underline-offset-4">
        See all orders
      </Link>
    </section>
  );
}

function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-12" aria-busy>
      <div>
        <div className="h-3 w-40 animate-pulse bg-sand-2" />
        <div className="mt-4 h-12 w-64 animate-pulse bg-sand-2" />
      </div>
      <div className="h-[106px] animate-pulse border-y border-ink/10 bg-sand-2/40" />
      <RowSkeleton />
    </div>
  );
}
