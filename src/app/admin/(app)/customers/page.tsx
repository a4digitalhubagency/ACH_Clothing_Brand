import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { SearchIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/features/admin/auth";
import { listCustomers } from "@/features/admin/customers";
import { ago, RowSkeleton } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Customers</h1>
      <Suspense fallback={<RowSkeleton count={6} />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Customers({ searchParams }: Pick<PageProps<"/admin/customers">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const customers = await listCustomers(q);
  const now = new Date().getTime();

  return (
    <>
      <Form action="/admin/customers" className="relative">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone" />
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Name, email or phone"
          aria-label="Search customers"
          className="h-12 w-full border border-ink/15 bg-sand pl-10 pr-3 text-[16px] placeholder:text-stone/90 focus:border-ink focus:outline-none"
        />
      </Form>

      {customers.length ? (
        <Reveal key={q} className="divide-y divide-ink/10 border-t border-ink/10">
          {customers.map((c) => (
            <Link key={c.email} href={`/admin/customers/${encodeURIComponent(c.email)}`} className="flex flex-col gap-1 py-4 active:bg-sand-2/60">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-[15px] font-medium">{c.name}</p>
                <p className="shrink-0 font-mono text-[13px]">{c.spent.map((s) => formatMoney(s.total, s.currency)).join(" + ")}</p>
              </div>
              <p className="truncate text-[13px] text-stone">{c.email}</p>
              <p className="text-[12px] text-stone">
                {c.orders} {c.orders === 1 ? "order" : "orders"} · last {ago(c.lastOrderAt, now)}
                {c.hasAccount && " · has an account"}
              </p>
            </Link>
          ))}
        </Reveal>
      ) : (
        <div className="border-t border-ink/10 pt-10">
          <p className="display text-[28px] leading-none">{q ? "No matches." : "No customers yet."}</p>
          <p className="mt-3 text-[14px] text-stone">{q ? `Nobody who has paid matches “${q}”.` : "Everyone who pays for an order shows up here."}</p>
        </div>
      )}
    </>
  );
}
