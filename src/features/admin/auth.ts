import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hashToken } from "@/features/orders/tokens";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

// One owner, no passwords. A sign-in link is emailed to the owner's address;
// opening it and tapping "Sign in" starts a 30-day session on that device.
// The database keeps hashes only, so a leaked table can't sign anyone in.

export const ADMIN_COOKIE = "ach_admin";
export const SESSION_DAYS = 30;
export const LINK_MINUTES = 15;

/** The address allowed in, or null when none is configured. */
export function ownerEmail() {
  return (env.ADMIN_EMAIL ?? env.ADMIN_NOTIFICATION_EMAIL ?? null)?.toLowerCase() ?? null;
}

export type Admin = { email: string; sessionId: string };

/** The signed-in owner, or null. Reads the cookie, so callers sit behind <Suspense>. */
export async function getAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({ where: { tokenHash: hashToken(token) } });
  await io(); // the expiry check reads the clock
  if (!session || session.expiresAt < new Date()) return null;
  // Changing ADMIN_EMAIL signs out sessions started by the old address.
  if (session.email !== ownerEmail()) return null;
  return { email: session.email, sessionId: session.id };
}

/** Every admin page and action starts here. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/sign-in");
  return admin;
}
