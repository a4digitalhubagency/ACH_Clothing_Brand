import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getInbox } from "@/features/admin/inbox";
import { ago, RowSkeleton } from "@/features/admin/ui/bits";
import { Reveal } from "@/features/admin/ui/reveal-list";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Inbox</h1>
      <Suspense fallback={<RowSkeleton count={4} />}>
        <Inbox />
      </Suspense>
    </div>
  );
}

type Msg = Awaited<ReturnType<typeof getInbox>>["open"][number];

async function Inbox() {
  await requireAdmin();
  const { open, done, subscribers } = await getInbox();
  const now = new Date().getTime();

  return (
    <>
      <p className="-mt-4 text-[15px] text-stone">
        {open.length ? `${open.length} ${open.length === 1 ? "message is" : "messages are"} waiting for a reply.` : "You’re all caught up."}
      </p>

      {open.length > 0 ? (
        <Reveal className="divide-y divide-ink/10 border-t border-ink/10">
          {open.map((m) => (
            <MessageRow key={m.id} m={m} now={now} />
          ))}
        </Reveal>
      ) : (
        <div className="border-t border-ink/10 pt-10">
          <p className="display text-[34px] leading-none">Inbox zero.</p>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-stone">Messages from the contact page land here and in your email. Each one gets a person, so each one gets a reply.</p>
        </div>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="border-b border-ink pb-3 text-[12px] font-medium uppercase tracking-[0.14em]">
            Done <span className="font-mono text-stone">{done.length}</span>
          </h2>
          <div className="divide-y divide-ink/10">
            {done.map((m) => (
              <MessageRow key={m.id} m={m} now={now} quiet />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3 border-t border-ink/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-medium uppercase tracking-[0.14em]">Mailing list</p>
          <p className="mt-1 text-[14px] text-stone">
            <span className="font-mono text-ink">{subscribers}</span> {subscribers === 1 ? "person has" : "people have"} signed up.
          </p>
        </div>
        {subscribers > 0 && (
          <a href="/admin/subscribers.csv" download className="flex h-11 items-center self-start border border-ink/15 px-4 text-[13px] font-medium hover:border-ink">
            Download list (CSV)
          </a>
        )}
      </section>
    </>
  );
}

function MessageRow({ m, now, quiet }: { m: Msg; now: number; quiet?: boolean }) {
  return (
    <Link href={`/admin/inbox/${m.id}`} className="flex gap-3 py-4 transition-colors active:bg-sand-2/60">
      <span className={cn("mt-2 size-2 shrink-0 rounded-full", quiet ? "bg-transparent" : "bg-verdigris-deep")} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn("truncate text-[15px]", quiet ? "text-stone" : "font-medium")}>{m.name}</p>
          <p className="shrink-0 text-[12px] text-stone">{ago(m.createdAt, now)}</p>
        </div>
        {m.subject && <p className={cn("truncate text-[14px]", quiet && "text-stone")}>{m.subject}</p>}
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-stone">{m.message}</p>
      </div>
    </Link>
  );
}
