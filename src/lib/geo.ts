import type { Currency } from "@/lib/money";

// The visitor's country, from Vercel's edge (x-vercel-ip-country), kept in a
// readable cookie by the proxy. It only picks defaults: the currency someone
// sees first and the country checkout opens on. Their own choices win.

export const GEO_COOKIE = "ach_geo";

export const currencyForCountry = (country: string | null | undefined): Currency => (country === "NG" ? "NGN" : "USD");

/** Client only. */
export function readGeo(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${GEO_COOKIE}=([A-Z]{2})`));
  return m ? m[1] : null;
}

/**
 * Runs in <head> before first paint: sets <html data-currency> from the saved
 * choice, else the country, else USD, so prices never flash the wrong one.
 * Kept tiny and dependency-free; it is inlined as a string.
 */
export const CURRENCY_BOOT = `try{var c=localStorage.getItem("ach:currency");if(c!=="USD"&&c!=="NGN"){var m=document.cookie.match(/(?:^|; )${GEO_COOKIE}=([A-Z]{2})/);c=m&&m[1]==="NG"?"NGN":"USD"}document.documentElement.dataset.currency=c}catch(e){}`;
