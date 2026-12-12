import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { orderCookie, tokenMatches } from "@/features/orders/tokens";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

// Emailed order links land here: a valid key sets the same cookie checkout
// sets, then the order page opens as usual. A bad or replaced key just shows
// the locked page, which offers a fresh link.
export async function GET(request: Request, ctx: RouteContext<"/order/[code]/open">) {
  const code = decodeURIComponent((await ctx.params).code).toUpperCase();
  const key = new URL(request.url).searchParams.get("k") ?? undefined;
  const order = await db.order.findUnique({ where: { code }, select: { accessTokenHash: true, linkTokenHash: true } });

  if (order?.linkTokenHash && tokenMatches(key, order.linkTokenHash)) {
    // The cookie holds the link key; the page accepts either secret.
    (await cookies()).set(orderCookie(code).name, key!, {
      path: orderCookie(code).path,
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 180,
    });
  }
  redirect(`/order/${code}`);
}
