import "server-only";

import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// Order codes are for people: short, unambiguous when read aloud or typed from
// an email (no 0/O, 1/I/L, U). 30^5 ≈ 24M, so a code is a label, not a key.
// What unlocks an order is a 256-bit token the buyer's browser keeps; the
// database stores only its hash.

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function newOrderCode() {
  let s = "";
  for (let i = 0; i < 5; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `ACH-22-${s}`;
}

export function newAccessToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenMatches(token: string | undefined, hash: string) {
  if (!token) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The cookie that proves this browser placed the order. Scoped to its page. */
export const orderCookie = (code: string) => ({
  name: `ach_order_${code}`,
  path: `/order/${code}`,
});
