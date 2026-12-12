import Link from "next/link";

const SERVICES = [
  { title: "Shipping", body: "Delivered to Nigeria, the US, Canada and Europe.", link: { href: "/shipping", label: "Delivery & returns" } },
  { title: "Secure checkout", body: "Pay in naira or dollars. Card details never touch our servers.", link: { href: "/faq", label: "Payment FAQ" } },
  { title: "Sizing", body: "Not sure between two sizes? Tell us your measurements.", link: { href: "/contact", label: "Ask about fit" } },
  { title: "Client services", body: "Questions about an order or a piece? Write to us.", link: { href: "/contact", label: "Contact us" } },
];

/** A quiet row of practical promises before the footer. */
export function Services() {
  return (
    <section aria-label="Services" className="border-t border-ink/10 bg-sand">
      <div className="container-page grid gap-12 py-20 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10 lg:py-24">
        {SERVICES.map((s) => (
          <div key={s.title} className="flex flex-col items-center gap-3 text-center">
            <h3 className="eyebrow text-[10.5px]">{s.title}</h3>
            <p className="max-w-[260px] text-[14px] leading-relaxed text-stone">{s.body}</p>
            <Link href={s.link.href} className="text-[13px] underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">
              {s.link.label}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
