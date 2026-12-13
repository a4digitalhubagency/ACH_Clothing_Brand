import type { Metadata } from "next";
import { Suspense } from "react";

import { safeNext } from "@/features/account/auth";
import { ConfirmAccountLink } from "@/features/account/ui/sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// The emailed link lands here and waits for a tap, so a mail scanner opening
// the link can't use it up first.
export default function ConfirmPage({ searchParams }: PageProps<"/account/confirm">) {
  return (
    <div className="container-page flex justify-center pb-28 pt-[140px] lg:pt-[180px]">
      <div className="w-full max-w-md">
        <h1 className="display text-[clamp(48px,8vw,88px)] leading-[0.95]">Welcome.</h1>
        <p className="mt-5 text-[16px] leading-relaxed text-stone">Tap continue to sign in on this device.</p>
        <Suspense fallback={<div className="mt-10 h-14" />}>
          <Token searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Token({ searchParams }: Pick<PageProps<"/account/confirm">, "searchParams">) {
  const sp = await searchParams;
  return <ConfirmAccountLink token={typeof sp.t === "string" ? sp.t : ""} next={safeNext(sp.next)} />;
}
