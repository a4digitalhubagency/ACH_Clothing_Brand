import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hashToken } from "@/features/orders/tokens";
import { db } from "@/lib/db";

// Customer accounts. Sign in (or sign up: the same thing) by a one-time link
// emailed to the address; opening it and tapping "Continue" starts a session.
// Separate tables and cookie from the admin, so a customer session can never
// open the admin, even for the owner's address.

export const ACCOUNT_COOKIE = "ach_account";
export const SESSION_DAYS = 90;
export const LINK_MINUTES = 30;

export type Customer = { id: string; email: string; name: string | null; sessionId: string };

/** The signed-in customer, or null. Reads the cookie, so callers sit behind <Suspense>. */
export async function getCustomer(): Promise<Customer | null> {
  const token = (await cookies()).get(ACCOUNT_COOKIE)?.value;
  if (!token) return null;
  const session = await db.customerSession.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  await io(); // the expiry check reads the clock
  if (!session || session.expiresAt < new Date()) return null;
  return { id: session.user.id, email: session.user.email, name: session.user.name, sessionId: session.id };
}

export async function requireCustomer(next = "/account"): Promise<Customer> {
  const customer = await getCustomer();
  if (!customer) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return customer;
}

/** Only same-site paths, so the sign-in link can't bounce people elsewhere. */
export const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?!\/)[\w\-/?=&.%]*$/.test(v) ? v : "/account");
