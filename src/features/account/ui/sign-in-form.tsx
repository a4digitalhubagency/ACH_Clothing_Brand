"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { DURATION, EASE } from "@/lib/motion";

import { confirmAccountLink, requestAccountLink, type LinkState } from "../auth-actions";

export function AccountSignInForm({ next, email }: { next: string; email?: string }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(requestAccountLink, {});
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
          <p className="eyebrow text-verdigris-deep">Check your email</p>
          <p className="mt-3 text-[16px] leading-relaxed">
            We sent a sign-in link to <span className="font-medium">{state.sent}</span>. It works once, for 30 minutes. Open it on this device to stay signed in here.
          </p>
          <button type="button" onClick={() => setAgain(1)} className="mt-6 min-h-11 text-[14px] text-stone underline underline-offset-4 hover:text-ink">
            Use a different email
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
          <input type="hidden" name="next" value={next} />
          <Field id="email" name="email" type="email" label="Email" autoComplete="email" inputMode="email" defaultValue={state.sent ?? email} error={state.error} required />
          <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full justify-between">
            {pending ? "Sending…" : "Email me a link"} <ArrowRight />
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

export function ConfirmAccountLink({ token, next }: { token: string; next: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  if (!token || error) {
    return (
      <div className="mt-10 border-t border-ink/10 pt-8" role="alert">
        <p className="text-[16px] leading-relaxed">{error ?? "This link is incomplete. Ask for a new one."}</p>
        <Link href="/account/sign-in" className="mt-6 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium underline underline-offset-4">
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
          const res = await confirmAccountLink(token, next);
          if (res?.error) setError(res.error);
        })
      }
    >
      {pending ? "Signing in…" : "Continue"} <ArrowRight />
    </Button>
  );
}
