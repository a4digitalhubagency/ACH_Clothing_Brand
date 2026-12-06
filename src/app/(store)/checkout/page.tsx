import type { Metadata } from "next";

import { CheckoutForm } from "@/features/checkout/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="container-page pb-28 pt-[120px] lg:pt-[140px]">
      <h1 className="display mb-12 text-[clamp(52px,7vw,104px)]">Checkout</h1>
      <CheckoutForm />
    </div>
  );
}
