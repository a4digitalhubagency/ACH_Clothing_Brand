import Link from "next/link";
import { SHIPS_FROM, SHIPS_TO } from "@/lib/market";

const SERVICES = [
  { title: "Shipping", body: `From ${SHIPS_FROM} to ${SHIPS_TO}.`, link: { href: "/shipping", label: "Delivery & returns" } },
  { title: "Secure checkout", body: "Pay in Canadian dollars, US dollars or naira. Card details never touch our servers.", link: { href: "/faq", label: "Payment FAQ" } },
  { title: "Sizing", body: "Not sure between two sizes? Tell us your measurements.", link: { href: "/contact", label: "Ask about fit" } },
  { title: "Client services", body: "Questions about an order or a piece? Write to us.", link: { href: "/contact", label: "Contact us" } },
];

/** Practical promises before the footer: a swipe rail of cards on a phone, a quiet row of four from sm up. */
export function Services() {
  return (
    <section aria-label="Services" className="border-t border-ink/10 bg-sand">
      <div className="container-page py-8 sm:py-20 lg:py-24">
        <div className="sm:grid sm:grid-cols-2 sm:gap-12 lg:grid-cols-4 lg:gap-10 max-sm:rail">
        {SERVICES.map((s) => (
          <Link
            key={s.title}
            href={s.link.href}
            className="group flex w-[70%] flex-col gap-3 border border-ink/10 p-5 sm:w-auto sm:items-center sm:border-0 sm:p-0 sm:text-center"
          >
            <h3 className="eyebrow text-[10.5px]">{s.title}</h3>
            <p className="flex-1 text-[13.5px] leading-relaxed text-stone sm:max-w-[260px] sm:flex-none sm:text-[14px]">{s.body}</p>
            <span className="text-[13px] underline decoration-ink/30 underline-offset-4 transition-colors group-hover:decoration-ink">
              {s.link.label}
            </span>
          </Link>
        ))}
        </div>
      </div>
    </section>
  );
}
