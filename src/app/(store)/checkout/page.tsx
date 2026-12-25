import type { Metadata } from "next";
import { Suspense } from "react";

import { LockIcon } from "@/components/ui/icons";
import { getCustomer } from "@/features/account/auth";
import { getCheckoutAccount } from "@/features/account/queries";
import { CheckoutForm, CheckoutSkeleton } from "@/features/checkout/checkout-form";
import { getDestinations } from "@/features/checkout/shipping";
import { processorsByCurrency } from "@/features/payments/provider";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div data-focused className="container-page pb-28 pt-[92px] lg:pt-[132px]">
      {/* Small on a phone: the form, not the title, should be what's in view. */}
      <header className="mb-5 flex items-center justify-between gap-4 lg:mb-12 lg:items-end lg:border-b lg:border-ink/10 lg:pb-8">
        <h1 className="display text-[32px] leading-none lg:text-[clamp(48px,6vw,88px)]">Checkout</h1>
        <p className="flex items-center gap-2 text-[12px] text-stone lg:text-[13px]">
          <LockIcon className="size-3.5 lg:size-4" /> Secure checkout<span className="hidden sm:inline"> · Guest friendly</span>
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
  return <CheckoutForm destinations={destinations} account={account} processors={processorsByCurrency()} />;
}
