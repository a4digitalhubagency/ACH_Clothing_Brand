import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getMessage } from "@/features/admin/inbox";
import { stamp, StatusPill, Thumbs } from "@/features/admin/ui/bits";
import { MessageActions } from "@/features/admin/ui/message-actions";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Message" };

export default function MessagePage({ params }: PageProps<"/admin/inbox/[id]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/inbox" className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-[13px] text-stone hover:text-ink">
        <span aria-hidden>←</span> Inbox
      </Link>
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand-2/50" />}>
        <Message params={params} />
      </Suspense>
    </div>
  );
}

async function Message({ params }: Pick<PageProps<"/admin/inbox/[id]">, "params">) {
  await requireAdmin();
  const found = await getMessage((await params).id);
  if (!found) notFound();
  const { message: m, orders } = found;
  const quoted = m.message.split("\n").map((l) => `> ${l}`).join("\n");
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your message to ACH"}`)}&body=${encodeURIComponent(`Hi ${m.name.split(" ")[0]},\n\n\n\n—\nOn ${stamp(m.createdAt)}, ${m.name} wrote:\n${quoted}`)}`;

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-16">
      <article>
        <p className="text-[12px] text-stone">{stamp(m.createdAt)}</p>
        <h1 className="display mt-2 text-[clamp(32px,6vw,44px)] leading-[1]">{m.name}</h1>
        <a href={`mailto:${m.email}`} className="mt-1 inline-block break-all text-[14px] text-stone underline decoration-ink/20 underline-offset-4">
          {m.email}
        </a>
        {m.subject && <p className="mt-8 text-[13px] font-medium uppercase tracking-[0.14em]">{m.subject}</p>}
        <p className="mt-3 whitespace-pre-wrap break-words text-[16px] leading-[1.7]">{m.message}</p>
      </article>

      <aside>
        <div className="mb-4 border-b border-ink pb-2.5 text-[12px] font-medium uppercase tracking-[0.14em]">Their orders</div>
        {orders.length ? (
          <ul className="divide-y divide-ink/10">
            {orders.map((o) => (
              <li key={o.code}>
                <Link href={`/admin/orders/${o.code}`} className="flex items-center gap-4 py-3 active:bg-sand-2/60">
                  <Thumbs lines={o.lines} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[13px] tracking-[0.06em]">{o.code}</p>
                    <StatusPill status={o.status} className="font-normal text-stone" />
                  </div>
                  <p className="font-mono text-[13px]">{formatMoney(o.total, o.currency)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-stone">No orders under this email.</p>
        )}
      </aside>

      <MessageActions id={m.id} handled={m.handledAt != null} replyHref={reply} firstName={m.name.split(" ")[0]} />
    </div>
  );
}
