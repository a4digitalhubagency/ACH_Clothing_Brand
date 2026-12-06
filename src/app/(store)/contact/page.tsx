import type { Metadata } from "next";

import { Reveal } from "@/components/ui/reveal";
import { ContactForm } from "@/features/content/contact-form";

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
        <div className="flex flex-col gap-6">
          {/* Production: an embedded map of the studio address. */}
          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-ink text-mist">
            <div className="absolute inset-0 bg-[linear-gradient(rgb(242_239_232/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(242_239_232/0.05)_1px,transparent_1px)] bg-[size:32px_32px]" />
            <p className="eyebrow relative">[Map · studio address from client]</p>
          </div>
          <dl className="grid grid-cols-2 gap-6 text-[14px]">
            <div><dt className="eyebrow text-[10px] text-stone">Email</dt><dd className="mt-2">[hello@client-domain]</dd></div>
            <div><dt className="eyebrow text-[10px] text-stone">Phone / WhatsApp</dt><dd className="mt-2">[Number from client]</dd></div>
            <div><dt className="eyebrow text-[10px] text-stone">Studio</dt><dd className="mt-2">[Address from client]</dd></div>
            <div><dt className="eyebrow text-[10px] text-stone">Hours</dt><dd className="mt-2">[Hours from client]</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
