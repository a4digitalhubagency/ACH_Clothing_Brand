"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";

import { subscribe } from "./actions";

import { CheckIcon } from "@/components/ui/icons";

type Status = "idle" | "loading" | "done" | "error";

// Saves the subscriber; the welcome email arrives with the Resend slice.
export function NewsletterForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  // Unique ids: the form can appear twice on a page (an empty home, and the footer).
  const id = useId();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("error");
      setError(email ? "That email doesn't look right. Check for typos." : "Enter your email to join.");
      return;
    }
    setStatus("loading");
    const res = await subscribe({ email, website: String(form.get("website") ?? "") });
    if (res.ok) return setStatus("done");
    setStatus("error");
    setError(res.error);
  }

  return (
    <div className="max-w-md">
      <AnimatePresence mode="wait" initial={false}>
        {status === "done" ? (
          <motion.p
            key="done"
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 border-b border-verdigris/50 py-4 text-[15px] text-sand"
          >
            <CheckIcon className="size-5 text-verdigris" /> You’re on the list. We’ll write when the next drop lands.
          </motion.p>
        ) : (
          <motion.form key="form" exit={{ opacity: 0 }} onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
            <label htmlFor={`${id}-email`} className="text-[13px] text-mist">
              Email address
            </label>
            <div
              className={`flex border-b transition-colors ${status === "error" ? "border-[#e2766e]" : "border-sand/30 focus-within:border-sand"}`}
            >
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={status === "error"}
                aria-describedby={status === "error" ? `${id}-error` : `${id}-hint`}
                onChange={() => status === "error" && setStatus("idle")}
                className="min-w-0 flex-1 bg-transparent py-4 text-[16px] text-sand placeholder:text-sand/65 focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="min-h-12 pl-4 text-[14px] font-medium text-sand transition-opacity disabled:opacity-50"
              >
                {status === "loading" ? "Joining…" : "Join"}
              </button>
            </div>
            {status === "error" ? (
              <p id={`${id}-error`} className="text-[12px] text-[#f0a49e]">
                {error}
              </p>
            ) : (
              <p id={`${id}-hint`} className="text-[12px] text-mist">
                One email per drop. Unsubscribe anytime.
              </p>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
