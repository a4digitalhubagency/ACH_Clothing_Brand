import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 bg-ink px-6 text-center text-sand">
      <div>
        <p className="eyebrow text-mist">404</p>
        <h1 className="display mt-4 text-[clamp(44px,6vw,80px)]">Anything can happen. Not this page.</h1>
      </div>
      <Link href="/" className="border border-sand/25 px-7 py-4 text-sm transition-colors hover:border-sand">
        Back to the shop
      </Link>
    </main>
  );
}
