import Link from "next/link";

// Lives outside the store layout, so it carries its own wordmark and the few
// places people usually meant to go: never a dead end.
const LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?new=1", label: "New arrivals" },
  { href: "/contact", label: "Contact us" },
];

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col bg-chocolate px-6 text-sand">
      <Link href="/" className="display mx-auto mt-6 text-[24px] leading-none tracking-[0.18em]">
        ACH
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center gap-10 pb-16 text-center">
        <div>
          <p className="eyebrow text-mist">404</p>
          <h1 className="display mt-4 text-[clamp(40px,6vw,80px)] leading-none">This page isn’t here.</h1>
          <p className="mx-auto mt-5 max-w-xs text-[14px] text-mist">The link may be old, or the piece may have sold through.</p>
        </div>
        <nav aria-label="Try instead" className="flex w-full max-w-xs flex-col border-t border-sand/15">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-14 items-center justify-between border-b border-sand/15 text-[15px] transition-colors hover:text-verdigris">
              {l.label} <span aria-hidden>→</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
