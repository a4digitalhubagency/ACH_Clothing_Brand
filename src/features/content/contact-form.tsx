"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

// Preview: validates and fakes the send. Production: a Server Action that
// emails the admin inbox through Resend.
export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const next: Record<string, string> = {};
    if (!d.name?.trim()) next.name = "Tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email ?? "")) next.email = "Enter a valid email so we can reply.";
    if ((d.message ?? "").trim().length < 10) next.message = "Add a little more detail (10+ characters).";
    setErrors(next);
    if (Object.keys(next).length) return document.getElementById(Object.keys(next)[0])?.focus();
    setState("sending");
    await new Promise((r) => setTimeout(r, 900));
    setState("sent");
  }

  if (state === "sent")
    return (
      <div role="status" className="flex flex-col gap-3 bg-sand-2 p-8">
        <CheckIcon className="size-6 text-verdigris-deep" />
        <p className="display text-[32px]">Message received.</p>
        <p className="text-stone">We reply within [response time]. If it’s about an order, keep your ACH-22 code handy.</p>
      </div>
    );

  const field = (id: string, label: string, el: "input" | "textarea", extra: Record<string, string> = {}) => {
    const Tag = el;
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-[13px] font-medium">{label}</label>
        <Tag
          id={id}
          name={id}
          aria-invalid={!!errors[id]}
          aria-describedby={errors[id] ? `${id}-err` : undefined}
          className={cn(
            "border bg-sand px-3 text-[15px] focus:outline-none",
            el === "input" ? "h-12" : "min-h-36 py-3",
            errors[id] ? "border-danger" : "border-ink/15 focus:border-ink",
          )}
          {...extra}
        />
        {errors[id] && <p id={`${id}-err`} className="text-[12px] text-danger">{errors[id]}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Name", "input", { autoComplete: "name" })}
        {field("email", "Email", "input", { type: "email", autoComplete: "email" })}
      </div>
      {field("order", "Order code (optional)", "input", { placeholder: "ACH-22-XXXXX" })}
      {field("message", "Message", "textarea")}
      <Button type="submit" size="lg" disabled={state === "sending"} className="self-start">
        {state === "sending" ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
