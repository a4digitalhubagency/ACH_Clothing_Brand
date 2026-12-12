import { NextResponse, type NextRequest } from "next/server";

import { GEO_COOKIE } from "@/lib/geo";

// Remembers the visitor's country (from Vercel's edge header) in a cookie the
// page can read before it paints. Pages stay static; only this header-sized
// step runs per request, and only until the cookie exists.
export function proxy(request: NextRequest) {
  const res = NextResponse.next();
  if (request.cookies.has(GEO_COOKIE)) return res;
  const country = request.headers.get("x-vercel-ip-country")?.toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) {
    res.cookies.set(GEO_COOKIE, country, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Pages only: not assets, images, API routes or webhooks.
  matcher: ["/((?!api|_next/static|_next/image|images|brand|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
