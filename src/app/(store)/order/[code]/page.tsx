import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderLinkForm, OrderView, type OrderViewModel } from "@/features/checkout/order-confirmation";
import { getOrderForViewer, type ViewerOrder } from "@/features/orders/access";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function OrderPage({ params, searchParams }: PageProps<"/order/[code]">) {
  return (
    <div className="relative bg-chocolate text-sand">
      <div className="container-page min-h-[88svh] pb-28 pt-[128px] lg:pt-[150px]">
        <Suspense fallback={<div className="h-[60svh]" aria-hidden="true" />}>
          <Order params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Order({ params, searchParams }: PageProps<"/order/[code]">) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  const sp = await searchParams;
  // ACH- codes, and UP- from before the rename back to ACH.
  if (!/^(ACH|UP)-[A-Z0-9]{5}$/.test(code)) notFound();

  const view = await getOrderForViewer(code);
  // A made-up code looks the same as someone else's, so codes can't be probed.
  if (view.state !== "open") return <Locked code={code} />;
  const notice = sp.payment === "declined" ? "declined" : sp.paid === "1" ? "returned" : undefined;
  return <OrderView order={toViewModel(view.order)} notice={notice} />;
}

function toViewModel(o: ViewerOrder): OrderViewModel {
  const money = (n: number) => formatMoney(n, o.currency);
  const country = new Intl.DisplayNames(["en"], { type: "region" }).of(o.shipCountryCode) ?? o.shipCountryCode;
  return {
    code: o.code,
    status: o.status,
    email: o.email,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    holdUntil: o.reservations[0]?.expiresAt.toISOString() ?? null,
    name: `${o.shipFirstName} ${o.shipLastName}`,
    address: [o.shipLine1, o.shipLine2, o.shipCity, o.shipRegion, o.shipPostalCode, country].filter(Boolean).join(", "),
    shippingMethod: o.shippingMethod,
    trackingUrl: o.trackingUrl,
    trackingNumber: o.trackingNumber,
    lines: o.lines.map((l) => ({
      sku: l.sku,
      slug: l.variant?.product.slug ?? null,
      name: l.name,
      size: l.size,
      colour: l.colour,
      qty: l.quantity,
      image: l.imageUrl,
      total: money(l.lineTotal),
    })),
    subtotal: money(o.subtotal),
    discount: o.discount > 0 ? money(o.discount) : null,
    shipping: money(o.shippingTotal),
    tax: o.taxTotal > 0 ? { label: o.taxLabel ?? "Tax", amount: money(o.taxTotal) } : null,
    total: money(o.total),
    currency: o.currency,
    guest: o.userId === null,
  };
}

function Locked({ code }: { code: string }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 text-center">
      <p className="eyebrow text-mist">Order {code}</p>
      <h1 className="display text-[clamp(44px,6vw,80px)] leading-[0.95]">This order is private.</h1>
      <p className="text-[15px] text-mist">
        Open it on the device you ordered from, or we’ll email a link to the address on the order.
      </p>
      <OrderLinkForm code={code} />
      <Link href="/contact" className="text-[13px] text-mist underline decoration-sand/30 underline-offset-[6px] hover:text-sand">
        Not your email any more? Contact client services
      </Link>
    </div>
  );
}
