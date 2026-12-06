import type { Metadata } from "next";
import { Suspense } from "react";

import { OrderConfirmation } from "@/features/checkout/order-confirmation";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[code]">) {
  return (
    <div className="bg-ink text-sand">
      <div className="container-page min-h-[80svh] py-[140px]">
        <Suspense>
          <Confirmation params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Confirmation({ params }: Pick<PageProps<"/order/[code]">, "params">) {
  const { code } = await params;
  return <OrderConfirmation code={decodeURIComponent(code)} />;
}
