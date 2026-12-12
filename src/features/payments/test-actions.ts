"use server";

import { randomBytes } from "node:crypto";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { flushSoon } from "@/features/email/outbox";
import { db } from "@/lib/db";

import { activeProvider } from "./provider";
import { signTestEvent } from "./test-provider";
import type { PaymentEvent } from "./types";
import { handleWebhook } from "./webhook";

/**
 * The test checkout's Pay and Decline buttons. They sign an event exactly
 * like a provider would and hand it to the same webhook handler, then send
 * the buyer back the way a real hosted page does.
 */
export async function completeTestPayment(ref: string, outcome: "succeeded" | "failed") {
  if (activeProvider()?.id !== "test") throw new Error("Test payments are off.");
  const payment = await db.payment.findUnique({
    where: { provider_providerRef: { provider: "test", providerRef: ref } },
    include: { order: { select: { code: true } } },
  });
  if (!payment) throw new Error("Unknown test payment.");

  const event: PaymentEvent = {
    id: `evt_${randomBytes(10).toString("hex")}`,
    type: outcome === "succeeded" ? "payment.succeeded" : "payment.failed",
    ref,
    amount: payment.amount,
    currency: payment.currency,
  };
  const body = JSON.stringify(event);
  const res = await handleWebhook("test", body, new Headers(signTestEvent(body)));
  if (res.status !== 200) throw new Error(`Webhook said ${res.status}`);
  flushSoon();
  if (res.stockMoved) revalidateTag(CATALOG_TAG, "max");

  redirect(outcome === "succeeded" ? `/order/${payment.order.code}?paid=1` : `/order/${payment.order.code}?payment=declined`);
}
