import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { requireCustomer } from "@/features/account/auth";
import { signOutCustomer } from "@/features/account/auth-actions";
import { getAccount } from "@/features/account/queries";
import { AddressActions } from "@/features/account/ui/address-actions";
import type { OrderStatus } from "@/generated/prisma/client";
import { formatMoney, type Currency } from "@/lib/money";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const STATUS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid · packing soon",
  PROCESSING: "Being packed",
  SHIPPED: "On its way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Toronto" });
const regions = new Intl.DisplayNames(["en"], { type: "region" });

export default function AccountPage() {
  return (
    <div className="container-page pb-28 pt-[140px] lg:pt-[180px]">
      <Suspense fallback={<div className="h-[60svh]" aria-busy />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const customer = await requireCustomer();
  const account = await getAccount(customer.id);
  if (!account) return null;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-16">
      <header className="flex flex-col gap-5">
        <h1 className="display text-[clamp(48px,8vw,96px)] leading-[0.95]">Your account</h1>
        <div className="flex flex-wrap items-center justify-between gap-3 text-[15px] text-stone">
          <span className="break-all">{account.email}</span>
          <form action={signOutCustomer}>
            <button type="submit" className="min-h-11 text-[14px] text-ink underline underline-offset-4">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section aria-labelledby="orders-title">
        <h2 id="orders-title" className="border-b border-ink pb-3 text-[13px] font-medium uppercase tracking-[0.14em]">
          Orders
        </h2>
        {account.orders.length === 0 ? (
          <div className="pt-8">
            <p className="text-[15px] text-stone">No orders yet. Orders you place with {account.email} show up here.</p>
            <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center text-[14px] font-medium underline underline-offset-4">
              Shop now
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-ink/10">
            {account.orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.code}`} className="flex items-center gap-4 py-5 transition-colors active:bg-sand-2/60">
                  <div className="relative h-[70px] w-14 shrink-0 bg-sand-2">
                    {o.lines[0]?.imageUrl && <Image src={o.lines[0].imageUrl} alt="" fill sizes="56px" className="object-contain p-1" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-mono text-[14px] tracking-[0.06em]">{o.code}</p>
                      <p className="shrink-0 font-mono text-[14px]">{formatMoney(o.total, o.currency as Currency)}</p>
                    </div>
                    <p className="mt-1 truncate text-[13px] text-stone">{o.lines.map((l) => (l.quantity > 1 ? `${l.name} ×${l.quantity}` : l.name)).join(", ")}</p>
                    <p className="mt-1 text-[12px] text-stone">
                      {DAY.format(o.createdAt)} · <span className="text-ink">{STATUS[o.status]}</span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="addresses" aria-labelledby="addresses-title" className="scroll-mt-28">
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <h2 id="addresses-title" className="text-[13px] font-medium uppercase tracking-[0.14em]">
            Addresses
          </h2>
          <Link href="/account/addresses/new" className="text-[14px] font-medium underline underline-offset-4">
            Add an address
          </Link>
        </div>
        {account.addresses.length === 0 ? (
          <p className="pt-8 text-[15px] text-stone">No saved addresses. Save one here, or tick “Save to my account” at checkout.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {account.addresses.map((a) => (
              <li key={a.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="text-[15px] leading-relaxed">
                  <p className="font-medium">
                    {a.firstName} {a.lastName}
                    {a.isDefault && <span className="eyebrow ml-3 text-[10px] text-verdigris-deep">Default</span>}
                  </p>
                  <p className="text-stone">{[a.line1, a.line2, a.city, a.region, a.postalCode].filter(Boolean).join(", ")}</p>
                  <p className="text-stone">
                    {regions.of(a.countryCode) ?? a.countryCode} · {a.phone}
                  </p>
                </div>
                <AddressActions id={a.id} isDefault={a.isDefault} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
