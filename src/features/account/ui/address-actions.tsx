"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { deleteAddress, makeDefaultAddress } from "../addresses";

export function AddressActions({ id, isDefault }: { id: string; isDefault: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const btn = "inline-flex min-h-11 items-center text-[14px] underline underline-offset-4 disabled:text-stone";

  if (confirm)
    return (
      <div className="flex shrink-0 items-center gap-5" role="group" aria-label="Delete this address?">
        <button type="button" disabled={pending} onClick={() => start(() => deleteAddress(id))} className={`${btn} text-danger`}>
          {pending ? "Deleting…" : "Delete it"}
        </button>
        <button type="button" onClick={() => setConfirm(false)} className={btn}>
          Keep
        </button>
      </div>
    );

  return (
    <div className="flex shrink-0 items-center gap-5">
      <Link href={`/account/addresses/${id}`} className={btn}>
        Edit
      </Link>
      {!isDefault && (
        <button type="button" disabled={pending} onClick={() => start(() => makeDefaultAddress(id))} className={btn}>
          Make default
        </button>
      )}
      <button type="button" onClick={() => setConfirm(true)} className={`${btn} text-stone`}>
        Delete
      </button>
    </div>
  );
}
