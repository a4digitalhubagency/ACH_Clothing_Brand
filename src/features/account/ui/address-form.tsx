"use client";

import Link from "next/link";
import { useActionState } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { Check, Field, Select } from "@/components/ui/field";
import type { Address } from "@/generated/prisma/client";

import { saveAddress, type AddressState } from "../addresses";

export function AddressForm({ address, countries }: { address: Address | null; countries: Array<{ code: string; name: string }> }) {
  const [state, action, pending] = useActionState<AddressState, FormData>(saveAddress.bind(null, address?.id ?? null), {});
  const e = state.fields ?? {};
  return (
    <form action={action} noValidate className="mt-10 flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <Field id="firstName" label="First name" autoComplete="given-name" defaultValue={address?.firstName} error={e.firstName} />
        <Field id="lastName" label="Last name" autoComplete="family-name" defaultValue={address?.lastName} error={e.lastName} />
      </div>
      <Select id="countryCode" label="Country" autoComplete="country" defaultValue={address?.countryCode ?? countries[0]?.code} error={e.countryCode}>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </Select>
      <Field id="line1" label="Street address" autoComplete="address-line1" defaultValue={address?.line1} error={e.line1} />
      <Field id="line2" label="Apartment, suite, etc." autoComplete="address-line2" defaultValue={address?.line2 ?? ""} hint="Optional" />
      <div className="grid grid-cols-2 gap-3">
        <Field id="city" label="City" autoComplete="address-level2" defaultValue={address?.city} error={e.city} />
        <Field id="region" label="State / region" autoComplete="address-level1" defaultValue={address?.region} error={e.region} />
      </div>
      <Field id="postalCode" label="Postcode" autoComplete="postal-code" defaultValue={address?.postalCode ?? ""} hint="Optional" />
      <Field id="phone" label="Phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={address?.phone} error={e.phone} hint="Only for the courier, on delivery day." />
      <Check name="isDefault" label="Use this address first at checkout" defaultChecked={address?.isDefault} />
      <div className="mt-2 flex flex-col gap-3">
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full justify-between">
          {pending ? "Saving…" : "Save address"} <ArrowRight />
        </Button>
        <Link href="/account#addresses" className="inline-flex min-h-11 items-center justify-center text-[14px] text-stone underline underline-offset-4">
          Cancel
        </Link>
      </div>
    </form>
  );
}
