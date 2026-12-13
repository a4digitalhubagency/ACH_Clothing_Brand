import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { activeProvider } from "@/features/payments/provider";
import { completeTestPayment } from "@/features/payments/test-actions";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

// Stands in for the provider's hosted page while there are no live keys.
// Deliberately plain, and clearly labelled, so nobody mistakes it for the store.
export default function TestPayPage({ params }: PageProps<"/pay/test/[ref]">) {
  return (
    <main className="grid min-h-svh place-items-center bg-[#eceef1] px-5 py-10 font-sans text-[#1b1f24]">
      <Suspense fallback={null}>
        <Card params={params} />
      </Suspense>
    </main>
  );
}

async function Card({ params }: Pick<PageProps<"/pay/test/[ref]">, "params">) {
  if (activeProvider()?.id !== "test") notFound();
  const { ref } = await params;
  const payment = await db.payment.findUnique({
    where: { provider_providerRef: { provider: "test", providerRef: ref } },
    include: { order: { select: { code: true, email: true } } },
  });
  if (!payment) notFound();

  const pay = completeTestPayment.bind(null, ref, "succeeded");
  const decline = completeTestPayment.bind(null, ref, "failed");
  const settled = payment.status !== "PENDING";

  return (
    <div className="w-full max-w-sm rounded-xl bg-white p-7 shadow-[0_20px_60px_rgb(0_0_0/0.08)]">
      <p className="inline-block rounded bg-[#fff3cd] px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#7a5b00]">Test mode · no money moves</p>
      <p className="mt-6 text-[13px] text-[#5d6570]">Pay Upscale</p>
      <p className="mt-1 text-[34px] font-semibold tracking-tight">{formatMoney(payment.amount, payment.currency)}</p>
      <p className="mt-1 text-[13px] text-[#5d6570]">
        Order {payment.order.code} · {payment.order.email}
      </p>
      {settled ? (
        <p className="mt-8 rounded-lg bg-[#f2f4f7] p-4 text-[14px]">This payment is already {payment.status.toLowerCase()}.</p>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          <form action={pay}>
            <button className="h-12 w-full rounded-lg bg-[#1b1f24] text-[15px] font-medium text-white">Pay {formatMoney(payment.amount, payment.currency)}</button>
          </form>
          <form action={decline}>
            <button className="h-12 w-full rounded-lg border border-[#d5d9de] text-[15px]">Decline card</button>
          </form>
        </div>
      )}
    </div>
  );
}
