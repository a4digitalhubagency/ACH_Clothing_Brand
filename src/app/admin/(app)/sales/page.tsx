import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getSales } from "@/features/admin/sales";
import { RowSkeleton, Thumbs } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { formatMoney, type Currency } from "@/lib/money";

export const metadata: Metadata = { title: "Sales" };

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const CURRENCIES: Currency[] = ["NGN", "USD"];

export default function SalesPage() {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin" className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-[13px] text-stone hover:text-ink">
        <span aria-hidden>←</span> Today
      </Link>
      <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Sales</h1>
      <Suspense fallback={<RowSkeleton count={5} />}>
        <Sales />
      </Suspense>
    </div>
  );
}

async function Sales() {
  await requireAdmin();
  const { months, top } = await getSales();
  const keys = [...new Set(months.map((m) => m.month))];
  const get = (month: string, c: Currency) => months.find((m) => m.month === month && m.currency === c);
  const max = Object.fromEntries(CURRENCIES.map((c) => [c, Math.max(1, ...months.filter((m) => m.currency === c).map((m) => m.total))]));

  if (keys.length === 0)
    return <p className="-mt-4 text-[15px] text-stone">No paid orders in the last 12 months yet. Totals appear here as orders come in.</p>;

  return (
    <>
      <p className="-mt-4 text-[15px] text-stone">Paid orders by month, last 12 months. Refunded and cancelled orders don’t count.</p>

      <section>
        <h2 className="border-b border-ink pb-3 text-[13px] font-medium uppercase tracking-[0.14em]">By month</h2>
        <Reveal className="divide-y divide-ink/10">
          {keys.map((k) => {
            const orders = CURRENCIES.reduce((a, c) => a + (get(k, c)?.orders ?? 0), 0);
            return (
              <div key={k} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[15px] font-medium">{MONTH.format(new Date(`${k}-01T00:00:00Z`))}</p>
                  <p className="text-[12px] text-stone">
                    {orders} {orders === 1 ? "order" : "orders"}
                  </p>
                </div>
                <div className="mt-2.5 flex flex-col gap-1.5">
                  {CURRENCIES.map((c) => {
                    const total = get(k, c)?.total ?? 0;
                    return (
                      <div key={c} className="grid grid-cols-[1fr_auto] items-center gap-3">
                        <div className="h-1.5 bg-sand-2" aria-hidden>
                          <div className="h-full bg-verdigris-deep" style={{ width: `${(total / max[c]) * 100}%` }} />
                        </div>
                        <p className="w-28 text-right font-mono text-[13px]">{formatMoney(total, c)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </Reveal>
      </section>

      {top.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between border-b border-ink pb-3">
            <h2 className="text-[13px] font-medium uppercase tracking-[0.14em]">Best sellers</h2>
            <span className="text-[12px] text-stone">Last 90 days</span>
          </div>
          <ol className="divide-y divide-ink/10">
            {top.map((t, i) => (
              <li key={t.name} className="flex items-center gap-4 py-3.5">
                <span className="w-4 font-mono text-[13px] text-stone">{i + 1}</span>
                <Thumbs lines={[{ imageUrl: t.image, name: t.name }]} size={36} />
                <p className="min-w-0 flex-1 truncate text-[15px]">{t.name}</p>
                <p className="shrink-0 font-mono text-[13px]">{t.quantity} sold</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
