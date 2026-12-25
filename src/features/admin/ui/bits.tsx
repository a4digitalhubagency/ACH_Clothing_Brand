import Image from "next/image";
import Link from "next/link";

import type { OrderStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

import { countryName, type OrderCard } from "../orders";

const STATUS: Record<OrderStatus, { label: string; dot: string }> = {
  PENDING_PAYMENT: { label: "Awaiting payment", dot: "border border-stone/60" },
  PAID: { label: "To ship", dot: "bg-verdigris-deep" },
  PROCESSING: { label: "To ship", dot: "bg-verdigris-deep" },
  SHIPPED: { label: "Shipped", dot: "bg-chocolate" },
  DELIVERED: { label: "Delivered", dot: "bg-stone/50" },
  CANCELLED: { label: "Cancelled", dot: "bg-stone/30" },
  REFUNDED: { label: "Refunded", dot: "bg-stone/30" },
};

export const statusLabel = (s: OrderStatus) => STATUS[s].label;

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[12px] font-medium", className)}>
      <span className={cn("size-2 rounded-full", STATUS[status].dot)} aria-hidden />
      {STATUS[status].label}
    </span>
  );
}

const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "America/Toronto" });
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "America/Toronto" });

/** "just now", "12 min ago", "3 h ago", "yesterday", "12 Dec". Store time (Toronto). */
export function ago(d: Date, now: number) {
  const min = Math.round((now - d.getTime()) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.round(min / 60)} h ago`;
  if (min < 48 * 60) return "yesterday";
  return DAY.format(d);
}

/** "12 Dec, 14:02" in store time. */
export const stamp = (d: Date) => `${DAY.format(d)}, ${TIME.format(d)}`;

export const pieces = (lines: Array<{ quantity: number }>) => {
  const n = lines.reduce((a, l) => a + l.quantity, 0);
  return `${n} ${n === 1 ? "piece" : "pieces"}`;
};

/** Up to three garments, overlapping like cards in a hand. */
export function Thumbs({ lines, size = 44 }: { lines: Array<{ imageUrl: string | null; name: string }>; size?: number }) {
  const shown = lines.slice(0, 3);
  return (
    <div className="flex shrink-0" aria-hidden>
      {shown.map((l, i) => (
        <div
          key={i}
          className="relative shrink-0 border border-sand bg-sand-2"
          style={{ width: size, height: Math.round(size * 1.25), marginLeft: i ? -Math.round(size * 0.4) : 0, zIndex: 3 - i }}
        >
          {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes={`${size}px`} className="object-contain p-0.5" />}
        </div>
      ))}
    </div>
  );
}

/** One order in a list: who, where, what, how much, how long ago. */
export function OrderRow({ order, now, showStatus = true, hint }: { order: OrderCard; now: number; showStatus?: boolean; hint?: React.ReactNode }) {
  const when = order.paidAt ?? order.createdAt;
  return (
    <Link
      href={`/admin/orders/${order.code}`}
      className="group flex items-center gap-4 py-4 transition-colors active:bg-sand-2/60"
    >
      <Thumbs lines={order.lines} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-[15px] font-medium">
            {order.shipFirstName} {order.shipLastName}
          </p>
          <p className="shrink-0 font-mono text-[13px]">{formatMoney(order.total, order.currency)}</p>
        </div>
        <p className="mt-0.5 truncate text-[13px] text-stone">
          {order.shipCity}, {countryName(order.shipCountryCode)} · {pieces(order.lines)}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-3 text-[12px] text-stone">
          <span className="font-mono tracking-[0.06em]">{order.code}</span>
          <span className="flex items-center gap-3">
            {hint}
            {showStatus ? <StatusPill status={order.status} className="font-normal" /> : <span>{order.paidAt ? "Paid" : "Placed"} {ago(when, now)}</span>}
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Same shape as a row, so the list doesn't jump when it arrives. */
export function RowSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className="divide-y divide-ink/10" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-center gap-4 py-4">
          <div className="h-[55px] w-[44px] animate-pulse bg-sand-2" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/5 animate-pulse bg-sand-2" />
            <div className="h-3 w-3/5 animate-pulse bg-sand-2" />
            <div className="h-3 w-1/4 animate-pulse bg-sand-2" />
          </div>
        </li>
      ))}
    </ul>
  );
}
