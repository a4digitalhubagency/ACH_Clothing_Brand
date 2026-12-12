import { revalidateTag } from "next/cache";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { releaseExpiredHolds } from "@/features/orders/holds";
import { env } from "@/lib/env";

// Gives back stock held by orders that were never paid. Checkout also sweeps
// on every order, so this only has to catch quiet periods.
export async function GET(request: Request) {
  const secret = env.CRON_SECRET;
  const allowed = secret ? request.headers.get("authorization") === `Bearer ${secret}` : env.NODE_ENV !== "production";
  if (!allowed) return new Response("Unauthorized", { status: 401 });

  const result = await releaseExpiredHolds();
  if (result.released > 0) revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json(result);
}
