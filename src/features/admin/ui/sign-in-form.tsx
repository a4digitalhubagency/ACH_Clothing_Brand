"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { DURATION, EASE } from "@/lib/motion";

import { confirmSignIn, requestSignIn, type SignInState } from "../auth-actions";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestSignIn, {});
  const [again, setAgain] = useState(0);
  const sent = state.sent && again === 0;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div
          key="sent"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.base, ease: EASE }}
          className="mt-10 border-t border-ink/10 pt-8"
          role="status"
        >
          <p className="eyebrow text-verdigris-deep">Check your inbox</p>
          <p className="mt-3 text-[15px] leading-relaxed">
            If <span className="font-medium">{state.sent}</span> is the owner’s address, a sign-in link is on its way. It works once, for 15 minutes.
          </p>
          <button type="button" onClick={() => setAgain(1)} className="mt-6 min-h-11 text-[14px] text-stone underline underline-offset-4 hover:text-ink">
            Use a different address
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          action={(fd) => {
            setAgain(0);
            action(fd);
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.quick }}
          className="mt-10 flex flex-col gap-5"
          noValidate
        >
          <Field
            id="email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            inputMode="email"
            defaultValue={state.sent}
            error={state.error}
            required
          />
          <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full justify-between">
            {pending ? "Sending…" : "Email me a link"} <ArrowRight />
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

export function ConfirmSignIn({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  if (!token || error) {
    return (
      <div className="mt-10 border-t border-ink/10 pt-8" role="alert">
        <p className="text-[15px] leading-relaxed">{error ?? "This link is incomplete. Ask for a new one."}</p>
        <Link href="/admin/sign-in" className="mt-6 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium underline underline-offset-4">
          Get a new link
        </Link>
      </div>
    );
  }

  return (
    <Button
      size="lg"
      className="mt-10 w-full justify-between"
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        start(async () => {
          const res = await confirmSignIn(token);
          if (res?.error) setError(res.error);
        })
      }
    >
      {pending ? "Signing in…" : "Sign in"} <ArrowRight />
    </Button>
  );
}
