"use client";

import { AnimatePresence, motion } from "motion/react";

import { ChevronDown } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

// Form controls shared by checkout, contact and order lookup. One look, one
// behaviour: label above, error replaces hint, and the message slides in so
// the layout never jumps.

type Common = { id: string; label: string; error?: string; hint?: string; className?: string };

const control = (error?: string) =>
  cn(
    "w-full border bg-sand px-3 text-[16px] transition-[border-color,box-shadow] duration-200 placeholder:text-stone/60 focus:outline-none",
    error ? "border-danger shadow-[0_0_0_3px_rgb(163_39_31/0.08)]" : "border-ink/15 hover:border-ink/30 focus:border-ink focus:shadow-[0_0_0_3px_rgb(12_19_17/0.06)]",
  );

function Message({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <AnimatePresence initial={false} mode="wait">
      {error ? (
        <motion.p
          key="error"
          id={`${id}-error`}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="text-[12px] text-danger"
        >
          {error}
        </motion.p>
      ) : hint ? (
        <p key="hint" id={`${id}-hint`} className="text-[12px] text-stone">
          {hint}
        </p>
      ) : null}
    </AnimatePresence>
  );
}

const describedBy = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Field({ id, label, error, hint, className, ...input }: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <input id={id} name={id} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} className={cn(control(error), "h-12")} {...input} />
      <Message id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextArea({ id, label, error, hint, className, ...input }: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <textarea id={id} name={id} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} className={cn(control(error), "min-h-36 py-3")} {...input} />
      <Message id={id} error={error} hint={hint} />
    </div>
  );
}

export function Select({ id, label, error, hint, className, children, ...select }: Common & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <div className="relative">
        <select id={id} name={id} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} className={cn(control(error), "h-12 appearance-none pr-10")} {...select}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" />
      </div>
      <Message id={id} error={error} hint={hint} />
    </div>
  );
}

/** A checkbox with its label to the right, sized for thumbs. */
export function Check({ label, className, ...input }: { label: React.ReactNode; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-[14px]", className)}>
      <input type="checkbox" className="size-4 shrink-0 accent-ink" {...input} />
      <span>{label}</span>
    </label>
  );
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
