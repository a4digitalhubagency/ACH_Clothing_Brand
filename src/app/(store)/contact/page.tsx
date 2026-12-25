import type { Metadata } from "next";

import { Reveal } from "@/components/ui/reveal";
import { ContactForm } from "@/features/content/contact-form";
import { CONTACT_EMAIL } from "@/lib/market";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="container-page pb-28 pt-[140px] lg:pt-[180px]">
      <Reveal>
        <h1 className="display text-[clamp(56px,9vw,140px)]">Contact</h1>
        <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-stone">
          Questions about sizing, an order or a collaboration. We read everything.
        </p>
      </Reveal>
      <div className="mt-16 grid gap-16 lg:grid-cols-[1.1fr_0.9fr]">
        <ContactForm />
        <div className="flex flex-col gap-10 lg:border-l lg:border-ink/10 lg:pl-16">
          <div>
            <p className="eyebrow text-[10px] text-stone">Email</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="display tap-44 mt-3 block break-all text-[28px] leading-tight underline decoration-ink/20 underline-offset-[6px] transition-colors hover:decoration-ink">
              {CONTACT_EMAIL}
            </a>
          </div>
          <div>
            <p className="eyebrow text-[10px] text-stone">About an order</p>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink/75">
              Include your order code (it starts with ACH-). For a damaged or incorrect item, we’ll ask for photographs so we can help.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
