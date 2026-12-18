import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { countryName, getAdminOrder, TO_SHIP, type AdminOrder } from "@/features/admin/orders";
import { pieces, stamp, StatusPill } from "@/features/admin/ui/bits";
import { CopyButton } from "@/features/admin/ui/copy-button";
import { AttentionBanner, OrderActions } from "@/features/admin/ui/order-actions";
import { ReprintLabel } from "@/features/admin/ui/label-panel";
import { PackList } from "@/features/admin/ui/pack-list";
import { shippoReady } from "@/features/shipping/shippo";
import { formatMoney } from "@/lib/money";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[code]">): Promise<Metadata> {
  return { title: decodeURIComponent((await params).code).toUpperCase() };
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[code]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/orders" className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-[13px] text-stone hover:text-ink">
        <span aria-hidden>←</span> Orders
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: Pick<PageProps<"/admin/orders/[code]">, "params">) {
  await requireAdmin();
  const code = decodeURIComponent((await params).code).toUpperCase();
  const order = await getAdminOrder(code);
  if (!order) notFound();

  const money = (n: number) => formatMoney(n, order.currency);
  const toShip = TO_SHIP.includes(order.status);
  const flagged = order.events.filter((e) => e.type === "needs_attention" || e.type === "attention_resolved").at(-1);
  const address = [order.shipLine1, order.shipLine2, order.shipCity, order.shipRegion, order.shipPostalCode, countryName(order.shipCountryCode)]
    .filter(Boolean)
    .join(", ");
  const phoneDigits = order.phone.replace(/[^\d]/g, "");

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-start lg:gap-16">
      <div className="flex flex-col gap-10">
        <header>
          <StatusPill status={order.status} />
          <h1 className="mt-3 font-mono text-[clamp(26px,6vw,38px)] font-medium tracking-[0.08em]">{order.code}</h1>
          <p className="mt-2 text-[13px] text-stone">
            Placed {stamp(order.createdAt)}
            {order.paidAt && <> · Paid {stamp(order.paidAt)}</>}
          </p>
        </header>

        {flagged?.type === "needs_attention" && <AttentionBanner code={order.code} problem={flagged.note ?? "Payment needs a look."} />}

        <section>
          <Head title={toShip ? "Pack" : "Pieces"} aside={pieces(order.lines)} />
          {toShip ? (
            <PackList
              code={order.code}
              lines={order.lines.map((l) => ({ id: l.id, name: l.name, colour: l.colour, size: l.size, quantity: l.quantity, imageUrl: l.imageUrl }))}
            />
          ) : (
            <ul className="divide-y divide-ink/10">
              {order.lines.map((l) => (
                <li key={l.id} className="flex items-center gap-4 py-4">
                  <div className="relative h-[70px] w-14 shrink-0 bg-sand-2">
                    {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="56px" className="object-contain p-1" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px]">{l.name}</p>
                    <p className="text-[13px] text-stone">
                      {l.colour} · Size {l.size} · × {l.quantity}
                    </p>
                  </div>
                  <p className="font-mono text-[13px]">{money(l.lineTotal)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Shipping order={order} address={address} />
      </div>

      <div className="flex flex-col gap-10">
        <section>
          <Head title="Customer" />
          <p className="text-[15px] font-medium">
            {order.shipFirstName} {order.shipLastName}
          </p>
          <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order ${order.code}`)}`} className="mt-1 block break-all text-[14px] underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
            {order.email}
          </a>
          <p className="mt-1 font-mono text-[14px]">{order.phone}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a href={`tel:${order.phone.replace(/\s/g, "")}`} className="flex h-11 items-center justify-center border border-ink/15 text-[13px] font-medium hover:border-ink">
              Call
            </a>
            <a
              href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hi ${order.shipFirstName}, it’s Upscale about your order ${order.code}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 items-center justify-center border border-ink/15 text-[13px] font-medium hover:border-ink"
            >
              WhatsApp
            </a>
          </div>
        </section>

        <section>
          <Head title="Payment" />
          <dl className="flex flex-col gap-2 text-[14px]">
            <Row label="Subtotal" value={money(order.subtotal)} />
            {order.discount > 0 && <Row label={`Discount${order.promoCode ? ` · ${order.promoCode.code}` : ""}`} value={`−${money(order.discount)}`} />}
            <Row label={`Shipping${order.shippingMethod ? ` · ${order.shippingMethod}` : ""}`} value={money(order.shippingTotal)} />
            {order.taxTotal > 0 && <Row label={order.taxLabel ?? "Tax"} value={money(order.taxTotal)} />}
            <div className="mt-2 flex items-baseline justify-between border-t border-ink/10 pt-3">
              <dt className="font-medium">Total</dt>
              <dd className="font-mono text-[17px] font-medium">{money(order.total)}</dd>
            </div>
          </dl>
          {order.payments.length > 0 && (
            <ul className="mt-5 flex flex-col gap-1.5 text-[12px] text-stone">
              {order.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <span>
                    {p.provider === "test" ? "Test payment" : p.provider} · {p.status.toLowerCase()}
                  </span>
                  <span className="font-mono">{stamp(p.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <Head title="Activity" />
          <ol className="relative flex flex-col gap-4 border-l border-ink/10 pl-5">
            {!order.events.some((e) => e.type === "created") && <Event when={order.createdAt} label="Order placed" />}
            {order.events.map((e) => (
              <Event key={e.id} when={e.createdAt} label={eventLabel(e.type)} note={e.note} />
            ))}
          </ol>
        </section>
      </div>

      <OrderActions code={order.code} status={order.status} firstName={order.shipFirstName} shippo={shippoReady()} />
    </div>
  );
}

function Shipping({ order, address }: { order: AdminOrder; address: string }) {
  return (
    <section>
      <Head title="Ship to" aside={<CopyButton text={`${order.shipFirstName} ${order.shipLastName}\n${address}\n${order.phone}`} label="Copy address" />} />
      <p className="text-[15px]">
        {order.shipFirstName} {order.shipLastName}
      </p>
      <p className="mt-1 text-[14px] leading-relaxed text-stone">{address}</p>
      {order.labelId && !order.carrier && (
        <div className="mt-5 border-l-2 border-ink pl-3">
          <p className="text-[14px] font-medium">Label bought, not yet marked shipped</p>
          <ReprintLabel code={order.code} />
        </div>
      )}
      {order.carrier && (
        <div className="mt-5 border-l-2 border-ink pl-3">
          <p className="text-[14px] font-medium">
            {order.carrier}
            {order.trackingNumber && <span className="ml-2 font-mono font-normal">{order.trackingNumber}</span>}
          </p>
          <p className="mt-0.5 text-[12px] text-stone">
            {order.shippedAt && <>Shipped {stamp(order.shippedAt)}</>}
            {order.deliveredAt && <> · Delivered {stamp(order.deliveredAt)}</>}
          </p>
          {order.trackingUrl && (
            <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-[13px] underline underline-offset-4">
              Open tracking ↗
            </a>
          )}
          {order.labelId && <div><ReprintLabel code={order.code} /></div>}
        </div>
      )}
    </section>
  );
}

const EVENTS: Record<string, string> = {
  created: "Order placed",
  paid: "Paid",
  payment_failed: "Payment declined",
  needs_attention: "Flagged for a look",
  attention_resolved: "Marked handled",
  paid_late: "Paid after the hold ended",
  label_bought: "Label bought",
  shipped: "Shipped, customer emailed",
  ship_undone: "Shipping undone",
  delivered: "Marked delivered",
  cancelled: "Cancelled",
};
const eventLabel = (t: string) => EVENTS[t] ?? t.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function Event({ when, label, note }: { when: Date; label: string; note?: string | null }) {
  return (
    <li className="relative">
      <span className="absolute -left-[24.5px] top-1.5 size-2 rounded-full border border-ink/30 bg-sand" aria-hidden />
      <p className="text-[14px]">{label}</p>
      {note && <p className="mt-0.5 break-words text-[12px] text-stone">{note}</p>}
      <p className="mt-0.5 font-mono text-[11px] text-stone">{stamp(when)}</p>
    </li>
  );
}

function Head({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex min-h-8 items-center justify-between border-b border-ink pb-2.5">
      <h2 className="text-[12px] font-medium uppercase tracking-[0.14em]">{title}</h2>
      {aside && <span className="text-[12px] text-stone">{aside}</span>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-stone">{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy>
      <div>
        <div className="h-3 w-20 animate-pulse bg-sand-2" />
        <div className="mt-4 h-9 w-64 animate-pulse bg-sand-2" />
        <div className="mt-3 h-3 w-48 animate-pulse bg-sand-2" />
      </div>
      <div className="flex flex-col gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-[100px] w-20 animate-pulse bg-sand-2" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 animate-pulse bg-sand-2" />
              <div className="h-3 w-1/3 animate-pulse bg-sand-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
