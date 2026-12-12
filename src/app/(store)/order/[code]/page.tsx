import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderView, type OrderViewModel } from "@/features/checkout/order-confirmation";
import { getOrderForViewer, type ViewerOrder } from "@/features/orders/access";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[code]">) {
  return (
    <div className="relative bg-ink text-sand">
      <div className="container-page min-h-[88svh] pb-28 pt-[128px] lg:pt-[150px]">
        <Suspense fallback={<div className="h-[60svh]" aria-hidden="true" />}>
          <Order params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Order({ params }: Pick<PageProps<"/order/[code]">, "params">) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  if (!/^ACH-22-[A-Z0-9]{5}$/.test(code)) notFound();

  const view = await getOrderForViewer(code);
  if (view.state === "missing") notFound();
  if (view.state === "locked") return <Locked code={code} />;
  return <OrderView order={toViewModel(view.order)} />;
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
    total: money(o.total),
    currency: o.currency,
  };
}

function Locked({ code }: { code: string }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 text-center">
      <p className="eyebrow text-mist">Order {code}</p>
      <h1 className="display text-[clamp(44px,6vw,80px)] leading-[0.95]">This order is private.</h1>
      <p className="text-[15px] text-mist">
        Open this page on the device you ordered from, or use the link in your confirmation email. Need a hand? Write to us with your order code.
      </p>
      <Link href="/contact" className="text-[14px] underline decoration-sand/30 underline-offset-[6px] hover:decoration-sand">
        Contact client services
      </Link>
    </div>
  );
}
