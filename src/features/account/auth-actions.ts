"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { enqueue, flushSoon, overHourlyCap } from "@/features/email/outbox";
import { absolute, customerSignIn } from "@/features/email/templates";
import { hashToken, newAccessToken } from "@/features/orders/tokens";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

import { ACCOUNT_COOKIE, getCustomer, LINK_MINUTES, safeNext, SESSION_DAYS } from "./auth";

export type LinkState = { sent?: string; error?: string };

/**
 * "Email me a link". Works for new and returning customers alike, and answers
 * the same either way. At most three links per address per ten minutes.
 */
export async function requestAccountLink(_: LinkState, form: FormData): Promise<LinkState> {
  const parsed = z.email().max(200).safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Enter a valid email address." };
  const email = parsed.data;
  const next = safeNext(form.get("next"));

  if (await overHourlyCap("account-link")) return { error: "Too many sign-in requests right now. Try again in a few minutes." };
  const recent = await db.customerLoginToken.count({ where: { email, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  if (recent < 3) {
    const { token, hash } = newAccessToken();
    await db.$transaction(async (tx) => {
      const row = await tx.customerLoginToken.create({ data: { tokenHash: hash, email, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) } });
      const link = absolute(`/account/confirm?t=${token}${next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`);
      await enqueue(tx, `account-link:${row.id}`, "account-link", email, customerSignIn(link));
    });
    flushSoon();
  }
  return { sent: email };
}

/**
 * The button on the confirm page. Creates the account on first use, and claims
 * past guest orders placed with the same email: opening the link proves the
 * address is theirs.
 */
export async function confirmAccountLink(token: string, next: string): Promise<{ error: string } | void> {
  const hash = hashToken(token);
  const claimed = await db.customerLoginToken.updateMany({
    where: { tokenHash: hash, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  const row = claimed.count === 1 ? await db.customerLoginToken.findUnique({ where: { tokenHash: hash } }) : null;
  if (!row) return { error: "This link has been used or has expired. Ask for a new one." };

  const session = newAccessToken();
  await db.$transaction(async (tx) => {
    const user = await tx.user.upsert({ where: { email: row.email }, create: { email: row.email }, update: {} });
    await tx.order.updateMany({ where: { email: row.email, userId: null }, data: { userId: user.id } });
    await tx.customerSession.create({ data: { tokenHash: session.hash, userId: user.id, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) } });
  });
  (await cookies()).set(ACCOUNT_COOKIE, session.token, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 86_400,
  });
  redirect(safeNext(next));
}

export async function signOutCustomer() {
  const customer = await getCustomer();
  if (customer) await db.customerSession.delete({ where: { id: customer.sessionId } }).catch(() => {});
  (await cookies()).delete(ACCOUNT_COOKIE);
  redirect("/");
}
