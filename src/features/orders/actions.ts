"use server";

import { cookies } from "next/headers";
import { z } from "zod";

import { enqueue, flushSoon } from "@/features/email/outbox";
import { absolute, orderLink } from "@/features/email/templates";
import type { ProcessorId } from "@/features/payments/processors";
import { startPayment } from "@/features/payments/start";
import { db } from "@/lib/db";

import { newAccessToken, orderCookie, tokenMatches } from "./tokens";

/** The order page's Pay button. Only the browser that holds the order can use it. */
export async function payForOrder(code: string): Promise<{ ok: true; url: string; processor: ProcessorId } | { ok: false; error: string }> {
  const order = await db.order.findUnique({ where: { code }, select: { id: true, accessTokenHash: true, linkTokenHash: true } });
  const jar = await cookies();
  const secret = jar.get(orderCookie(code).name)?.value;
  const allowed = order && (tokenMatches(secret, order.accessTokenHash) || (order.linkTokenHash != null && tokenMatches(secret, order.linkTokenHash)));
  if (!order || !allowed) return { ok: false, error: "Open this order from the device you placed it on." };
  const res = await startPayment(order.id);
  if (!res.ok) return { ok: false, error: res.error };
  // The page leaves itself, after showing the hand-off.
  return { ok: true, url: res.url, processor: res.processor };
}

/**
 * "Email me a link" on a locked order page. The answer is the same whether
 * or not the email matches, so it can't be used to learn who ordered what.
 * One link per order per ten minutes keeps it from being used to spam.
 */
export async function requestOrderLink(code: string, rawEmail: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = z.email().max(200).safeParse(rawEmail.trim().toLowerCase());
  if (!email.success) return { ok: false, error: "Enter the email you ordered with." };

  const order = await db.order.findUnique({ where: { code }, select: { id: true, email: true } });
  if (order && order.email === email.data) {
    const { token, hash } = newAccessToken();
    const window = Math.floor(Date.now() / 600_000);
    await db.$transaction(async (tx) => {
      const before = await tx.emailOutbox.count({ where: { dedupeKey: `order-link:${code}:${window}` } });
      if (before > 0) return;
      await tx.order.update({ where: { id: order.id }, data: { linkTokenHash: hash } });
      await enqueue(tx, `order-link:${code}:${window}`, "order-link", order.email, orderLink(code, absolute(`/order/${code}/open?k=${token}`)));
    });
    flushSoon();
  }
  return { ok: true };
}
