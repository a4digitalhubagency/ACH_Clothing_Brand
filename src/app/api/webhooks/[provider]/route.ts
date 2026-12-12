import { revalidateTag } from "next/cache";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { flushSoon } from "@/features/email/outbox";
import { handleWebhook } from "@/features/payments/webhook";

// Providers retry anything that isn't a 2xx, so: a bad signature is a 400
// (never retried into success), a duplicate is a 200, and a failure while
// applying it is a 500 so the provider tries again. The event row is part of
// the same transaction, so a failed attempt leaves no trace to block a retry.
export async function POST(request: Request, ctx: RouteContext<"/api/webhooks/[provider]">) {
  const { provider } = await ctx.params;
  const res = await handleWebhook(provider, await request.text(), request.headers);
  if (res.status === 200) {
    flushSoon();
    if (res.stockMoved) revalidateTag(CATALOG_TAG, { expire: 0 });
  }
  return Response.json(res.body, { status: res.status });
}
