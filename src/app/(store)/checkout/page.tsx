import type { Metadata } from "next";

import { LockIcon } from "@/components/ui/icons";
import { CheckoutForm } from "@/features/checkout/checkout-form";
import { getDestinations } from "@/features/checkout/shipping";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const destinations = await getDestinations();
  return (
    <div className="container-page pb-28 pt-[112px] lg:pt-[132px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12 lg:border-b lg:border-ink/10 lg:pb-8">
        <h1 className="display text-[clamp(48px,6vw,88px)] leading-none">Checkout</h1>
        <p className="flex items-center gap-2 text-[13px] text-stone">
          <LockIcon className="size-4" /> Secure checkout · Guest friendly
        </p>
      </header>
      <CheckoutForm destinations={destinations} />
    </div>
  );
}
