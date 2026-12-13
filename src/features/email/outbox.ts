import "server-only";

import { after } from "next/server";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

import type { Email } from "./templates";
import { deliver } from "./transport";

const MAX_ATTEMPTS = 6;

type Client = Prisma.TransactionClient | typeof db;

/**
 * Queues an email. Pass the transaction that makes it true; a repeat key is
 * ignored. `notBefore` holds it back (an admin's undo window).
 */
export async function enqueue(tx: Client, dedupeKey: string, kind: string, to: string, email: Email, replyTo?: string, notBefore?: Date) {
  await tx.emailOutbox.createMany({
    data: [{ dedupeKey, kind, to, replyTo, subject: email.subject, html: email.html, text: email.text, notBefore }],
    skipDuplicates: true,
  });
}

/**
 * Public forms can send email to any address. These caps keep a script from
 * spending the day's sending quota, which order emails depend on.
 */
const HOURLY_CAP: Record<string, number> = { "contact-ack": 10, "contact-admin": 20, "account-link": 20, welcome: 20 };

export async function overHourlyCap(kind: string) {
  const cap = HOURLY_CAP[kind];
  if (!cap) return false;
  const sent = await db.emailOutbox.count({ where: { kind, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
  return sent >= cap;
}

/** Sends what's queued once the response is out. The cron picks up anything this misses. */
export function flushSoon() {
  after(() => drainOutbox().catch((e) => console.error("[email] drain failed", e)));
}

/** Sends once a held email is due: waits out the hold after the response, then drains. */
export function flushAfter(ms: number) {
  after(async () => {
    await new Promise((r) => setTimeout(r, ms));
    await drainOutbox().catch((e) => console.error("[email] drain failed", e));
  });
}

/**
 * Sends pending emails. Each claim bumps `attempts` under SKIP LOCKED, so two
 * drains never pick the same row in the same moment; Resend's idempotency key
 * covers the rarer overlap of a slow send and a retry.
 */
export async function drainOutbox(limit = 25) {
  const claimed = await db.$queryRaw<Array<{ id: string; dedupeKey: string; to: string; replyTo: string | null; subject: string; html: string; text: string; attempts: number }>>`
    UPDATE "EmailOutbox" e SET attempts = e.attempts + 1
    WHERE e.id IN (
      SELECT id FROM "EmailOutbox"
      WHERE status = 'PENDING' AND attempts < ${MAX_ATTEMPTS} AND ("notBefore" IS NULL OR "notBefore" <= now())
      ORDER BY "createdAt"
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING e.id, e."dedupeKey", e."to", e."replyTo", e.subject, e.html, e.text, e.attempts`;

  let sent = 0;
  for (const m of claimed) {
    try {
      await deliver({ to: m.to, replyTo: m.replyTo, subject: m.subject, html: m.html, text: m.text, idempotencyKey: m.dedupeKey });
      await db.emailOutbox.update({ where: { id: m.id }, data: { status: "SENT", sentAt: new Date(), lastError: null } });
      sent++;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error(`[email] ${m.dedupeKey} failed (attempt ${m.attempts})`, message);
      await db.emailOutbox.update({
        where: { id: m.id },
        data: { lastError: message.slice(0, 500), status: m.attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING" },
      });
    }
  }
  return { claimed: claimed.length, sent };
}
