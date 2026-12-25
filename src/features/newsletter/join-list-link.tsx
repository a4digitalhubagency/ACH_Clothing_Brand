"use client";

import { ArrowRight, buttonClass } from "@/components/ui/button";

/**
 * Takes the visitor to the list in the footer and puts the cursor in it, so
 * a page never shows the same form twice. Plain "#list" without JavaScript.
 */
export function JoinListLink() {
  return (
    <a
      href="#list"
      className={buttonClass("light", "lg", "self-start")}
      onClick={(e) => {
        const input = document.querySelector<HTMLInputElement>("#list input[type=email]");
        if (!input) return;
        e.preventDefault();
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById("list")?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
        window.setTimeout(() => input.focus({ preventScroll: true }), smooth ? 600 : 0);
      }}
    >
      Join the list <ArrowRight />
    </a>
  );
}
