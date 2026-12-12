"use server";

import { refresh } from "next/cache";

import { db } from "@/lib/db";

import { requireAdmin } from "./auth";

export async function setHandled(id: string, handled: boolean): Promise<{ ok: boolean }> {
  await requireAdmin();
  const r = await db.contactMessage.updateMany({ where: { id }, data: { handledAt: handled ? new Date() : null } });
  if (r.count) refresh();
  return { ok: r.count === 1 };
}
