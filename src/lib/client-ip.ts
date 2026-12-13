import "server-only";

import { createHash } from "node:crypto";

import { headers } from "next/headers";

/** A hash of the caller's IP (Vercel sets x-real-ip), for abuse limits. Null when unknown. */
export async function clientIpHash(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip ? createHash("sha256").update(`upscale:${ip}`).digest("hex").slice(0, 32) : null;
}
