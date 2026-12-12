import type { Metadata } from "next";

import { SignInForm } from "@/features/admin/ui/sign-in-form";
import { AdminMark } from "@/features/admin/ui/mark";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <AdminMark />
      <h1 className="display mt-14 text-[44px] leading-[0.95]">Sign in.</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-stone">We’ll email a one-time link to the store owner’s address. No password to remember.</p>
      <SignInForm />
    </main>
  );
}
