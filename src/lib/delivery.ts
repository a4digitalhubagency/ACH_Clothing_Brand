/** Adds business days (Mon–Fri) to a date. */
function addBusinessDays(from: Date, n: number) {
  const d = new Date(from);
  while (n > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) n--;
  }
  return d;
}

/** Business days an order takes to be made ready and dispatched, per the shipping policy. */
export const PROCESSING_DAYS = { min: 2, max: 4 };

/**
 * "Tue 15 – Fri 18 Dec": when an order placed today should arrive, counted in
 * business days: processing, then the courier's window. Client only.
 */
export function arrivalWindow(minDays: number, maxDays: number, from = new Date()) {
  const a = addBusinessDays(from, PROCESSING_DAYS.min + minDays);
  const b = addBusinessDays(from, PROCESSING_DAYS.max + maxDays);
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric" });
  const month = new Intl.DateTimeFormat("en-GB", { month: "short" });
  const sameMonth = a.getMonth() === b.getMonth();
  return `${day.format(a)}${sameMonth ? "" : ` ${month.format(a)}`} – ${day.format(b)} ${month.format(b)}`;
}
