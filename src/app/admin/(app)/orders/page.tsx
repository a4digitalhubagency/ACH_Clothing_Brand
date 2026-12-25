import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { SearchIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/features/admin/auth";
import { isView, listOrders, VIEWS, type View } from "@/features/admin/orders";
import { OrderRow, RowSkeleton } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Orders</h1>
      <Suspense fallback={<ListSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Orders({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const view: View = isView(sp.view) ? sp.view : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const { orders, counts } = await listOrders(view, q);
  const now = new Date().getTime();
  const href = (v: View) => `/admin/orders?${new URLSearchParams({ ...(v !== "all" && { view: v }), ...(q && { q }) })}`;

  return (
    <>
      <div className="flex flex-col gap-4">
        <Form action="/admin/orders" className="relative">
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone" />
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Code, name or email"
            aria-label="Search orders"
            className="h-12 w-full border border-ink/15 bg-sand pl-10 pr-3 text-[16px] placeholder:text-stone focus:border-ink focus:outline-none"
          />
        </Form>
        {/* Scrolls sideways on a phone rather than wrapping into a block. */}
        <nav aria-label="Filter orders" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <Link
              key={v}
              href={href(v)}
              aria-current={v === view ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2 border px-3.5 text-[13px] transition-colors",
                v === view ? "border-ink bg-chocolate text-sand" : "border-ink/15 text-ink hover:border-ink/40",
              )}
            >
              {VIEWS[v].label}
              <span className={cn("font-mono text-[12px]", v === view ? "text-sand/70" : "text-stone")}>{counts[v]}</span>
            </Link>
          ))}
        </nav>
      </div>

      {orders.length ? (
        <Reveal key={`${view}:${q}`} className="divide-y divide-ink/10 border-t border-ink/10">
          {orders.map((o) => (
            <OrderRow key={o.id} order={o} now={now} />
          ))}
        </Reveal>
      ) : (
        <div className="border-t border-ink/10 pt-10">
          <p className="display text-[28px] leading-none">{q ? "No matches." : "Nothing here."}</p>
          <p className="mt-3 text-[14px] text-stone">
            {q ? `No ${view === "all" ? "" : `${VIEWS[view].label.toLowerCase()} `}orders match “${q}”.` : "Orders in this state will show up here."}
          </p>
          {(q || view !== "all") && (
            <Link href="/admin/orders" className="mt-6 inline-flex min-h-11 items-center text-[14px] font-medium underline underline-offset-4">
              Show all orders
            </Link>
          )}
        </div>
      )}
      {orders.length === 100 && <p className="text-[12px] text-stone">Showing the latest 100. Search to find older orders.</p>}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <div className="h-12 border border-ink/10" />
      <div className="flex gap-2">
        {[64, 76, 80, 92].map((w) => (
          <div key={w} className="h-9 animate-pulse bg-sand-2" style={{ width: w }} />
        ))}
      </div>
      <RowSkeleton count={5} />
    </div>
  );
}
