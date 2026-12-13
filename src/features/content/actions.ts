"use server";

import { randomUUID } from "node:crypto";

import { z } from "zod";

import { db } from "@/lib/db";

import { enqueue, flushSoon, overHourlyCap } from "@/features/email/outbox";
import { contactAck, contactAdmin } from "@/features/email/templates";
import { env } from "@/lib/env";

// The owner gets an email they can reply to directly, and the sender gets a
// short note that it arrived.

const Input = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(120),
  email: z.email("Enter a valid email so we can reply.").max(200),
  order: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "Add a little more detail (10+ characters).").max(5000),
  // Honeypot: people never see it, bots fill every field.
  website: z.string().max(0).optional(),
});

export type ContactResult = { ok: true } | { ok: false; error?: string; fields?: Record<string, string> };

export async function sendContactMessage(raw: z.input<typeof Input>): Promise<ContactResult> {
  const parsed = Input.safeParse(raw);
  if (!parsed.success) {
    if (raw.website) return { ok: true }; // a bot: say thanks, store nothing
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { ok: false, fields };
  }
  const { name, email, order, message } = parsed.data;
  try {
    const subject = order ? `Order ${order.toUpperCase()}` : null;
    const address = email.toLowerCase();
    if (await overHourlyCap("contact-admin")) return { ok: false, error: "We’re getting a lot of messages right now. Please try again in an hour, or email us directly." };
    const id = randomUUID();
    await db.$transaction(async (tx) => {
      if (env.ADMIN_NOTIFICATION_EMAIL) {
        await enqueue(tx, `contact-admin:${id}`, "contact-admin", env.ADMIN_NOTIFICATION_EMAIL, contactAdmin({ name, email: address, subject, message }), address);
      }
      if (!(await overHourlyCap("contact-ack"))) await enqueue(tx, `contact-ack:${id}`, "contact-ack", address, contactAck());
    });
    flushSoon();
    return { ok: true };
  } catch (e) {
    console.error("[contact] save failed", e);
    return { ok: false, error: "We couldn't send that just now. Please try again in a minute." };
  }
}
