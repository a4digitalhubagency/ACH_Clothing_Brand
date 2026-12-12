"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { EMAIL_RE, Field, TextArea } from "@/components/ui/field";
import { CheckIcon } from "@/components/ui/icons";

import { sendContactMessage } from "./actions";

const EASE = [0.16, 1, 0.3, 1] as const;

export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [sent, setSent] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const next: Record<string, string> = {};
    if (!d.name?.trim()) next.name = "Tell us your name.";
    if (!EMAIL_RE.test(d.email ?? "")) next.email = "Enter a valid email so we can reply.";
    if ((d.message ?? "").trim().length < 10) next.message = "Add a little more detail (10+ characters).";
    setErrors(next);
    setFormError(undefined);
    if (Object.keys(next).length) return document.getElementById(Object.keys(next)[0])?.focus();

    start(async () => {
      const res = await sendContactMessage({ name: d.name, email: d.email, order: d.order || undefined, message: d.message, website: d.website });
      if (res.ok) return setSent(d.name.trim().split(" ")[0]);
      if (res.fields) setErrors(res.fields);
      setFormError(res.error);
    });
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent !== null ? (
        <motion.div
          key="sent"
          role="status"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="flex flex-col gap-4 bg-sand-2 p-8 sm:p-10"
        >
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 380, damping: 22 }}
            className="grid size-11 place-items-center rounded-full bg-ink text-sand"
          >
            <CheckIcon className="size-5" />
          </motion.span>
          <p className="display text-[36px] leading-none">Thank you, {sent}.</p>
          <p className="max-w-md text-stone">
            Your message is with client services. A person reads every one and replies by email. If it’s about an order, we’ll have it open when we write back.
          </p>
        </motion.div>
      ) : (
        <motion.form key="form" exit={{ opacity: 0, y: -8 }} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label="Name" autoComplete="name" error={errors.name} />
            <Field id="email" label="Email" type="email" inputMode="email" autoComplete="email" error={errors.email} />
          </div>
          <Field id="order" label="Order code (optional)" placeholder="ACH-22-XXXXX" autoCapitalize="characters" />
          <TextArea id="message" label="Message" error={errors.message} hint="Sizing, an order, a collaboration: anything." />
          {/* Honeypot, hidden from people and assistive tech. */}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
          {formError && (
            <p role="alert" className="text-[14px] text-danger">
              {formError}
            </p>
          )}
          <Button type="submit" size="lg" disabled={pending} className="self-start" aria-busy={pending}>
            {pending ? "Sending…" : "Send message"} {!pending && <ArrowRight />}
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
