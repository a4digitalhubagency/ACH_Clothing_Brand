"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { enqueue, flushSoon } from "@/features/email/outbox";
import { absolute, adminSignIn } from "@/features/email/templates";
import { hashToken, newAccessToken } from "@/features/orders/tokens";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

import { ADMIN_COOKIE, getAdmin, LINK_MINUTES, ownerEmail, SESSION_DAYS } from "./auth";

export type SignInState = { sent?: string; error?: string };

/**
 * "Email me a link". The answer is the same whether or not the address is the
 * owner's, so the form can't be used to discover it. Three links per ten
 * minutes at most, across everyone, so it can't be used to flood the inbox.
 */
export async function requestSignIn(_: SignInState, form: FormData): Promise<SignInState> {
  const parsed = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Enter the email address you use for the store." };
  const email = parsed.data;

  const owner = ownerEmail();
  if (!owner) {
    // Only reachable before setup; says how to fix it outside production.
    return { error: env.NODE_ENV === "production" ? "Sign-in isn’t set up yet." : "Set ADMIN_EMAIL in .env, then restart the server." };
  }

  const recent = await db.adminLoginToken.count({ where: { createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  if (email === owner && recent < 3) {
    const { token, hash } = newAccessToken();
    await db.$transaction(async (tx) => {
      const row = await tx.adminLoginToken.create({
        data: { tokenHash: hash, email, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) },
      });
      await enqueue(tx, `admin-sign-in:${row.id}`, "admin-sign-in", email, adminSignIn(absolute(`/admin/sign-in/confirm?t=${token}`)));
    });
    flushSoon();
  }
  return { sent: email };
}

/** The button on the confirm page. A link works once; a used or stale one says so. */
export async function confirmSignIn(token: string): Promise<{ error: string } | void> {
  const hash = hashToken(token);
  const owner = ownerEmail();
  // Claim it atomically: two taps (or a scanner and a person) can't both win.
  const claimed = await db.adminLoginToken.updateMany({
    where: { tokenHash: hash, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  const row = claimed.count === 1 ? await db.adminLoginToken.findUnique({ where: { tokenHash: hash } }) : null;
  if (!row || row.email !== owner) return { error: "This link has been used or has expired. Ask for a new one." };

  const session = newAccessToken();
  await db.adminSession.create({
    data: {
      tokenHash: session.hash,
      email: row.email,
      userAgent: (await headers()).get("user-agent")?.slice(0, 300),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
    },
  });
  (await cookies()).set(ADMIN_COOKIE, session.token, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 86_400,
  });
  redirect("/admin");
}

export async function signOut() {
  const admin = await getAdmin();
  if (admin) await db.adminSession.delete({ where: { id: admin.sessionId } }).catch(() => {});
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/sign-in");
}
