"use server";

import { z } from "zod";

import { enqueue, flushSoon, overHourlyCap } from "@/features/email/outbox";
import { welcome } from "@/features/email/templates";
import { db } from "@/lib/db";

export type SubscribeResult = { ok: true } | { ok: false; error: string };

/** Adds (or re-adds) an address to the drop list. Same answer whether new or known, so it can't probe who's subscribed. */
export async function subscribe(raw: { email: string; website?: string }): Promise<SubscribeResult> {
  if (raw.website) return { ok: true };
  const parsed = z.email().max(200).safeParse(raw.email?.trim());
  if (!parsed.success) return { ok: false, error: "That email doesn't look right. Check for typos." };
  const email = parsed.data.toLowerCase();
  try {
    const quiet = await overHourlyCap("welcome");
    await db.$transaction(async (tx) => {
      await tx.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: { unsubscribedAt: null } });
      if (!quiet) await enqueue(tx, `welcome:${email}`, "welcome", email, welcome()); // once per address, ever
    });
    flushSoon();
    return { ok: true };
  } catch (e) {
    console.error("[newsletter] subscribe failed", e);
    return { ok: false, error: "Something went wrong on our side. Try again in a moment." };
  }
}
