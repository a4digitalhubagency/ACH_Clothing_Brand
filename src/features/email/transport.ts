import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Resend } from "resend";

import { env } from "@/lib/env";

export type OutgoingEmail = { to: string; replyTo?: string | null; subject: string; html: string; text: string; idempotencyKey: string };

let client: Resend | null = null;

/**
 * Sends through Resend when it's configured. In development without a key,
 * each email is written to a local folder instead, so every flow can be
 * read end to end without sending anything.
 */
export async function deliver(email: OutgoingEmail): Promise<void> {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    client ??= new Resend(env.RESEND_API_KEY);
    const { error } = await client.emails.send(
      {
        from: env.EMAIL_FROM,
        to: email.to,
        replyTo: email.replyTo ?? env.ADMIN_NOTIFICATION_EMAIL ?? undefined,
        subject: email.subject,
        html: email.html,
        text: email.text,
      },
      // Resend drops a repeat of the same key for 24 hours, so a retry after
      // a timeout can't deliver twice.
      { idempotencyKey: email.idempotencyKey.slice(0, 256) },
    );
    if (error) throw new Error(`${error.name}: ${error.message}`);
    return;
  }

  if (env.NODE_ENV === "production") throw new Error("Email isn't configured: set RESEND_API_KEY and EMAIL_FROM.");

  const dir = join(tmpdir(), "ach-mail");
  await mkdir(dir, { recursive: true });
  const file = join(dir, `${Date.now()}-${email.idempotencyKey.replace(/[^\w.-]+/g, "_")}.html`);
  await writeFile(file, `<!-- To: ${email.to} | Subject: ${email.subject} -->\n${email.html}`);
  console.info(`[email] (dev) "${email.subject}" → ${email.to}  ${file}`);
}
