import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getCustomer, SOLD } from "@/features/admin/customers";
import { countryName } from "@/features/admin/orders";
import { OrderRow, RowSkeleton, stamp } from "@/features/admin/ui/bits";
import { CopyButton } from "@/features/admin/ui/copy-button";
import type { Currency } from "@/lib/money";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[email]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/customers" className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-[13px] text-stone hover:text-ink">
        <span aria-hidden>←</span> Customers
      </Link>
      <Suspense fallback={<RowSkeleton count={4} />}>
        <Customer params={params} />
      </Suspense>
    </div>
  );
}

async function Customer({ params }: Pick<PageProps<"/admin/customers/[email]">, "params">) {
  await requireAdmin();
  const customer = await getCustomer(decodeURIComponent((await params).email));
  if (!customer) notFound();
  const { orders } = customer;
  const latest = orders[0];
  const now = new Date().getTime();
  const spent = new Map<Currency, number>();
  for (const o of orders) if (SOLD.includes(o.status)) spent.set(o.currency as Currency, (spent.get(o.currency as Currency) ?? 0) + o.total);
  const addresses = [
    ...new Set(
      orders.map((o) =>
        [o.shipLine1, o.shipLine2, o.shipCity, o.shipRegion, o.shipPostalCode, countryName(o.shipCountryCode)].filter(Boolean).join(", "),
      ),
    ),
  ];

  return (
    <>
      <header>
        <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">{latest ? `${latest.shipFirstName} ${latest.shipLastName}` : customer.email}</h1>
        <p className="mt-3 text-[14px] text-stone">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
          {spent.size > 0 && ` · ${[...spent].map(([c, t]) => formatMoney(t, c)).join(" + ")} spent`}
          {customer.accountSince && ` · account since ${stamp(customer.accountSince).split(",")[0]}`}
        </p>
      </header>

      <section className="flex flex-col divide-y divide-ink/10 border-y border-ink/10">
        <Row label="Email" value={customer.email} copy>
          <a href={`mailto:${customer.email}`} className="text-[13px] font-medium underline underline-offset-4">
            Email
          </a>
        </Row>
        {latest && (
          <Row label="Phone" value={latest.phone} copy>
            <a href={`tel:${latest.phone}`} className="text-[13px] font-medium underline underline-offset-4">
              Call
            </a>
          </Row>
        )}
        {addresses.map((a, i) => (
          <Row key={a} label={i === 0 ? "Ships to" : "Also shipped to"} value={a} />
        ))}
      </section>

      {orders.length > 0 && (
        <section>
          <h2 className="border-b border-ink pb-3 text-[13px] font-medium uppercase tracking-[0.14em]">Orders</h2>
          <div className="divide-y divide-ink/10">
            {orders.map((o) => (
              <OrderRow key={o.id} order={o} now={now} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Row({ label, value, copy, children }: { label: string; value: string; copy?: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[12px] text-stone">{label}</p>
        <p className="mt-0.5 break-words text-[15px]">{value}</p>
      </div>
      <div className="flex shrink-0 items-center gap-4 pt-4">
        {children}
        {copy && <CopyButton text={value} label={label.toLowerCase()} />}
      </div>
    </div>
  );
}
