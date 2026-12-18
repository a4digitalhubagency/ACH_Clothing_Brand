import Link from "next/link";
import { SHIPS_FROM, SHIPS_TO } from "@/lib/market";

const SERVICES = [
  { title: "Shipping", body: `From ${SHIPS_FROM} to ${SHIPS_TO}.`, link: { href: "/shipping", label: "Delivery & returns" } },
  { title: "Secure checkout", body: "Pay in Canadian dollars, US dollars or naira. Card details never touch our servers.", link: { href: "/faq", label: "Payment FAQ" } },
  { title: "Sizing", body: "Not sure between two sizes? Tell us your measurements.", link: { href: "/contact", label: "Ask about fit" } },
  { title: "Client services", body: "Questions about an order or a piece? Write to us.", link: { href: "/contact", label: "Contact us" } },
];

/** Practical promises before the footer: tappable rows on a phone, a quiet row of four from sm up. */
export function Services() {
  return (
    <section aria-label="Services" className="border-t border-ink/10 bg-sand">
      <div className="container-page grid py-10 sm:grid-cols-2 sm:gap-12 sm:py-20 lg:grid-cols-4 lg:gap-10 lg:py-24">
        {SERVICES.map((s) => (
          <Link
            key={s.title}
            href={s.link.href}
            className="group flex items-center gap-4 border-b border-ink/10 py-5 last:border-b-0 sm:flex-col sm:gap-3 sm:border-b-0 sm:py-0 sm:text-center"
          >
            <div className="min-w-0 flex-1 sm:flex sm:flex-col sm:items-center sm:gap-3">
              <h3 className="eyebrow text-[10.5px]">{s.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-stone sm:mt-0 sm:max-w-[260px] sm:text-[14px]">{s.body}</p>
            </div>
            <span aria-hidden className="text-stone transition-transform group-hover:translate-x-0.5 sm:hidden">
              →
            </span>
            <span className="hidden text-[13px] underline decoration-ink/30 underline-offset-4 transition-colors group-hover:decoration-ink sm:inline">
              {s.link.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
