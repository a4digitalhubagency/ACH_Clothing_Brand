import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getToday } from "@/features/admin/orders";
import { ago, OrderRow, RowSkeleton, Thumbs } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today />
    </Suspense>
  );
}

const HOUR = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Lagos" });
const DATE = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });

async function Today() {
  await requireAdmin();
  const { toShip, attention, sales, messages, messageCount, restock } = await getToday();
  const now = new Date();
  const hour = Number(HOUR.format(now));
  const greeting = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";
  const waiting = toShip.length + attention.length + messageCount + (restock.length ? 1 : 0);

  return (
    <div className="flex flex-col gap-12">
      <header>
        <p className="eyebrow text-stone">{DATE.format(now)}</p>
        <h1 className="display mt-3 text-[clamp(44px,8vw,72px)] leading-[0.95]">{greeting}</h1>
        <p className="mt-4 text-[15px] text-stone">
          {waiting === 0 ? "Nothing is waiting on you." : `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you today.`}
        </p>
      </header>

      <section aria-label="Sales today" className="grid grid-cols-2 border-y border-ink/10">
        {(["NGN", "USD"] as const).map((c, i) => {
          const s = sales.find((x) => x.currency === c);
          return (
            <div key={c} className={i ? "border-l border-ink/10 py-5 pl-5" : "py-5 pr-5"}>
              <p className="eyebrow text-[10px] text-stone">Sold today · {c}</p>
              <p className="mt-2 font-mono text-[22px] font-medium tracking-tight">{formatMoney(s?.total ?? 0, c)}</p>
              <p className="mt-1 text-[12px] text-stone">{s ? `${s.count} ${s.count === 1 ? "order" : "orders"}` : "No orders yet"}</p>
            </div>
          );
        })}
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

      {messageCount > 0 && (
        <section>
          <SectionHead title="Messages" count={messageCount} hint={messageCount > messages.length ? "Newest 3" : undefined} />
          <Reveal className="divide-y divide-ink/10">
            {messages.map((m) => (
              <Link key={m.id} href={`/admin/inbox/${m.id}`} className="flex gap-3 py-4 active:bg-sand-2/60">
                <span className="mt-2 size-2 shrink-0 rounded-full bg-verdigris-deep" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[15px] font-medium">{m.name}</p>
                    <p className="shrink-0 text-[12px] text-stone">{ago(m.createdAt, now.getTime())}</p>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-stone">{m.subject ? `${m.subject} · ` : ""}{m.message}</p>
                </div>
              </Link>
            ))}
          </Reveal>
          {messageCount > messages.length && (
            <Link href="/admin/inbox" className="mt-2 inline-flex min-h-11 items-center text-[13px] font-medium underline underline-offset-4">
              All {messageCount} messages
            </Link>
          )}
        </section>
      )}

      {restock.length > 0 && (
        <section>
          <SectionHead title="Waiting on a restock" count={restock.reduce((a, r) => a + r.waiting, 0)} hint="People, by size" />
          <Reveal className="divide-y divide-ink/10">
            {restock.map((r) => (
              <Link key={r.id} href="/admin/stock" className="flex items-center gap-4 py-3.5 active:bg-sand-2/60">
                <Thumbs lines={[{ imageUrl: r.image, name: r.name }]} size={36} />
                <p className="min-w-0 flex-1 truncate text-[15px]">
                  {r.name} <span className="ml-1 font-mono text-[13px] text-stone">{r.size}</span>
                </p>
                <p className="shrink-0 text-[13px] text-verdigris-deep">{r.waiting} waiting</p>
              </Link>
            ))}
          </Reveal>
        </section>
      )}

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
      <p className="display text-[34px] leading-none">All done.</p>
      <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-stone">
        Every paid order has shipped and every message has a reply. New ones appear here, and in your email, as they come in.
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
