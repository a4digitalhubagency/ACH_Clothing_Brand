import type { Metadata } from "next";
import { Suspense } from "react";

import { LockIcon } from "@/components/ui/icons";
import { getCustomer } from "@/features/account/auth";
import { getCheckoutAccount } from "@/features/account/queries";
import { CheckoutForm, CheckoutSkeleton } from "@/features/checkout/checkout-form";
import { getDestinations } from "@/features/checkout/shipping";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div data-focused className="container-page pb-28 pt-[112px] lg:pt-[132px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12 lg:border-b lg:border-ink/10 lg:pb-8">
        <h1 className="display text-[clamp(48px,6vw,88px)] leading-none">Checkout</h1>
        <p className="flex items-center gap-2 text-[13px] text-stone">
          <LockIcon className="size-4" /> Secure checkout · Guest friendly
        </p>
      </header>
      <Suspense fallback={<CheckoutSkeleton />}>
        <Checkout />
      </Suspense>
    </div>
  );
}

/** Signed-in customers get their email and saved addresses filled in. */
async function Checkout() {
  const [destinations, customer] = await Promise.all([getDestinations(), getCustomer()]);
  const account = customer ? await getCheckoutAccount(customer.id) : null;
  return <CheckoutForm destinations={destinations} account={account} />;
}
