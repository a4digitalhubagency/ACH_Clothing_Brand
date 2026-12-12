import type { Metadata } from "next";
import { Suspense } from "react";

import { ConfirmSignIn } from "@/features/admin/ui/sign-in-form";
import { AdminMark } from "@/features/admin/ui/mark";

export const metadata: Metadata = { title: "Sign in" };

// The emailed link lands here and waits for a tap. Mail scanners open links
// to check them; a one-time link that signed in on GET would be spent by the
// scanner before the owner ever saw it.
export default function ConfirmPage({ searchParams }: PageProps<"/admin/sign-in/confirm">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <AdminMark />
      <h1 className="display mt-14 text-[44px] leading-[0.95]">Welcome back.</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-stone">Signs you in on this device for 30 days.</p>
      <Suspense fallback={<div className="mt-10 h-14" />}>
        <Token searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Token({ searchParams }: Pick<PageProps<"/admin/sign-in/confirm">, "searchParams">) {
  const t = (await searchParams).t;
  return <ConfirmSignIn token={typeof t === "string" ? t : ""} />;
}
