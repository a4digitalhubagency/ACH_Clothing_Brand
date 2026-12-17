/** How long Undo is offered after shipping. The customer's email is held a little longer. */
export const UNDO_MS = 5_000;

/** Couriers offered as one tap. A link pattern only where we know the carrier's public tracking URL. */
export const COURIERS: Array<{ name: string; track?: (n: string) => string }> = [
  { name: "Canada Post", track: (n) => `https://www.canadapost-postescanada.ca/track-reperez/en#/search?searchFor=${encodeURIComponent(n)}` },
  { name: "UPS", track: (n) => `https://www.ups.com/track?tracknum=${encodeURIComponent(n)}` },
  { name: "Purolator", track: (n) => `https://www.purolator.com/en/shipping/tracker?pin=${encodeURIComponent(n)}` },
  { name: "FedEx", track: (n) => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(n)}` },
  { name: "DHL", track: (n) => `https://www.dhl.com/global-en/home/tracking/tracking-express.html?submit=1&tracking-id=${encodeURIComponent(n)}` },
];

/** At or under this, a size counts as running low. */
export const LOW_STOCK = 2;
