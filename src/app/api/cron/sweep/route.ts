import { revalidateTag } from "next/cache";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { drainOutbox } from "@/features/email/outbox";
import { releaseExpiredHolds } from "@/features/orders/holds";
import { env } from "@/lib/env";

// Gives back stock held by orders that were never paid, and sends (or
// retries) queued email. Checkout and webhooks do both as they go, so this
// only catches quiet periods and failures.
export async function GET(request: Request) {
  const secret = env.CRON_SECRET;
  const allowed = secret ? request.headers.get("authorization") === `Bearer ${secret}` : env.NODE_ENV !== "production";
  if (!allowed) return new Response("Unauthorized", { status: 401 });

  // Holds first (they can queue back-in-stock emails), then send anything
  // still waiting in the outbox, including retries of earlier failures.
  const holds = await releaseExpiredHolds();
  if (holds.released > 0) revalidateTag(CATALOG_TAG, { expire: 0 });
  const email = await drainOutbox(100);
  return Response.json({ holds, email });
}
