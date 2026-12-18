import type { Currency } from "@/lib/money";

// The visitor's country, from Vercel's edge (x-vercel-ip-country), kept in a
// readable cookie by the proxy. It only picks defaults: the currency someone
// sees first and the country checkout opens on. Their own choices win.

export const GEO_COOKIE = "ach_geo";

export const currencyForCountry = (country: string | null | undefined): Currency =>
  country === "CA" ? "CAD" : country === "NG" ? "NGN" : "USD";

/** The market a currency stands for, when there's no better signal. */
export const countryForCurrency = (currency: Currency) => (currency === "CAD" ? "CA" : currency === "NGN" ? "NG" : "US");

// Without the edge header (local dev, other hosts) the time zone is the best
// signal left. Only zones that are unambiguously one market are listed.
const CANADA_ZONES = [
  "America/Toronto",
  "America/Montreal",
  "America/Vancouver",
  "America/Edmonton",
  "America/Winnipeg",
  "America/Regina",
  "America/Halifax",
  "America/Moncton",
  "America/St_Johns",
  "America/Whitehorse",
  "America/Yellowknife",
  "America/Iqaluit",
];
const ZONES: Record<string, string> = { "Africa/Lagos": "NG", ...Object.fromEntries(CANADA_ZONES.map((z) => [z, "CA"])) };

/** Client only: the visitor's country from the edge cookie, else their time zone. */
export function readGeo(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${GEO_COOKIE}=([A-Z]{2})`));
  if (m) return m[1];
  try {
    return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? null;
  } catch {
    return null;
  }
}

/**
 * Runs in <head> before first paint: sets <html data-currency> from the saved
 * choice, else the country, else USD, so prices never flash the wrong one.
 * Kept tiny and dependency-free; it is inlined as a string. Mirrors
 * currencyForCountry and ZONES above.
 */
export const CURRENCY_BOOT = `try{var c=localStorage.getItem("ach:currency");if(c!=="CAD"&&c!=="USD"&&c!=="NGN"){var m=document.cookie.match(/(?:^|; )${GEO_COOKIE}=([A-Z]{2})/),z=Intl.DateTimeFormat().resolvedOptions().timeZone,g=m?m[1]:(z==="Africa/Lagos"?"NG":${JSON.stringify(CANADA_ZONES)}.indexOf(z)>=0?"CA":"");c=g==="CA"?"CAD":g==="NG"?"NGN":"USD"}document.documentElement.dataset.currency=c}catch(e){}`;
