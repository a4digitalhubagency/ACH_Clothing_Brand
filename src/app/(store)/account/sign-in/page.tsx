import type { Metadata } from "next";
import { Suspense } from "react";

import { safeNext } from "@/features/account/auth";
import { AccountSignInForm } from "@/features/account/ui/sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function AccountSignInPage({ searchParams }: PageProps<"/account/sign-in">) {
  return (
    <div className="container-page flex justify-center pb-28 pt-[140px] lg:pt-[180px]">
      <div className="w-full max-w-md">
        <h1 className="display text-[clamp(48px,8vw,88px)] leading-[0.95]">Your account</h1>
        <p className="mt-5 text-[16px] leading-relaxed text-stone">
          Sign in or create an account with just your email. No password: we send you a link. Your past orders and saved addresses are waiting inside.
        </p>
        <Suspense fallback={<div className="mt-10 h-[148px]" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/account/sign-in">, "searchParams">) {
  const sp = await searchParams;
  return <AccountSignInForm next={safeNext(sp.next)} email={typeof sp.email === "string" ? sp.email.slice(0, 200) : undefined} />;
}
