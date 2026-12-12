"use server";

import { z } from "zod";

import { db } from "@/lib/db";

// Messages land in the ContactMessage table, where the admin inbox reads them.
// Emailing client services on arrival comes with the Resend slice.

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
    await db.contactMessage.create({
      data: { name, email: email.toLowerCase(), subject: order ? `Order ${order.toUpperCase()}` : null, message },
    });
    return { ok: true };
  } catch (e) {
    console.error("[contact] save failed", e);
    return { ok: false, error: "We couldn't send that just now. Please try again in a minute." };
  }
}
