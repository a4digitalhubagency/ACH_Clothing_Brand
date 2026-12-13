import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireCustomer } from "@/features/account/auth";
import { getAddress } from "@/features/account/queries";
import { AddressForm } from "@/features/account/ui/address-form";
import { getDestinations } from "@/features/checkout/shipping";

export const metadata: Metadata = { title: "Address", robots: { index: false } };

export default function AddressPage({ params }: PageProps<"/account/addresses/[id]">) {
  return (
    <div className="container-page flex justify-center pb-28 pt-[120px] lg:pt-[160px]">
      <div className="w-full max-w-md">
        <Link href="/account#addresses" className="-my-2 inline-flex min-h-11 items-center gap-2 text-[13px] text-stone hover:text-ink">
          <span aria-hidden>←</span> Your account
        </Link>
        <Suspense fallback={<div className="h-[60svh]" aria-busy />}>
          <Editor params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Editor({ params }: Pick<PageProps<"/account/addresses/[id]">, "params">) {
  const { id } = await params;
  const customer = await requireCustomer(`/account/addresses/${id}`);
  const [address, destinations] = await Promise.all([id === "new" ? null : getAddress(customer.id, id), getDestinations()]);
  if (id !== "new" && !address) notFound();
  return (
    <>
      <h1 className="display mt-6 text-[clamp(44px,7vw,72px)] leading-[0.95]">{address ? "Edit address" : "New address"}</h1>
      <AddressForm key={address?.id ?? "new"} address={address} countries={destinations.map((d) => ({ code: d.code, name: d.name }))} />
    </>
  );
}
