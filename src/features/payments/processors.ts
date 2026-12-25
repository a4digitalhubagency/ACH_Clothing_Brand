// What checkout tells a buyer about where they'll pay: the processor's name
// and the ways it takes money. Shared by the server (which picks the
// processor) and the client (which shows it before Pay).

export type ProcessorId = "test" | "stripe" | "bachs";

export const PROCESSORS: Record<ProcessorId, { name: string; methods: string[] }> = {
  // Wallets appear on Stripe's page on devices that support them.
  stripe: { name: "Stripe", methods: ["Card", "Apple Pay", "Google Pay"] },
  bachs: { name: "Bachs", methods: ["Bank transfer", "Card"] },
  test: { name: "the test checkout", methods: ["Card"] },
};
