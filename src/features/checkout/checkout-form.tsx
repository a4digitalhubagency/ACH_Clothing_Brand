"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

import { ArrowRight, Button, ButtonLink } from "@/components/ui/button";
import { Check, EMAIL_RE, Field, Select } from "@/components/ui/field";
import { ChevronDown, LockIcon } from "@/components/ui/icons";
import { Ticker } from "@/components/ui/ticker";
import { useCart } from "@/features/cart/cart-context";
import { PromoField } from "@/features/cart/cart-drawer";
import { useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { arrivalWindow } from "@/lib/delivery";
import { currencyForCountry, readGeo } from "@/lib/geo";
import { CURRENCIES } from "@/lib/money";
import { useIsClient, useStored, writeStored } from "@/lib/use-stored";

import { placeOrder, type Shortage } from "./actions";
import type { Destination } from "./shipping";
import { EASE } from "@/lib/motion";
import { usePaymentHandoff } from "@/features/payments/handoff";

// One page, four short sections, nothing asked twice. Guests are first-class:
// no account, no password. What costs money is visible before the button, and
// the button says exactly what it charges.

const SAVED = "ach:checkout-details";

type Details = {
  email: string;
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postal: string;
  phone: string;
  country: string;
};

const REQUIRED: Partial<Record<keyof Details, string>> = {
  email: "Enter your email so we can send your order code.",
  firstName: "Enter your first name.",
  lastName: "Enter your last name.",
  address1: "Enter your street address.",
  city: "Enter your city.",
  region: "Enter your state, province or region.",
  phone: "Enter a phone number the courier can call.",
};

function validate(name: string, value: string): string | undefined {
  const v = value.trim();
  const required = REQUIRED[name as keyof Details];
  if (required && !v) return required;
  if (name === "email" && !EMAIL_RE.test(v)) return "That email doesn't look right.";
  if (name === "phone" && v.replace(/\D/g, "").length < 6) return "Enter a phone number the courier can call.";
}

export type SavedAddress = {
  id: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string;
  postalCode: string | null;
  countryCode: string;
  phone: string;
  isDefault: boolean;
};
export type CheckoutAccount = { email: string; addresses: SavedAddress[] };

const fromAddress = (a: SavedAddress, email: string): Partial<Details> => ({
  email,
  firstName: a.firstName,
  lastName: a.lastName,
  address1: a.line1,
  address2: a.line2 ?? "",
  city: a.city,
  region: a.region,
  postal: a.postalCode ?? "",
  phone: a.phone,
  country: a.countryCode,
});

export function CheckoutForm({ destinations, account }: { destinations: Destination[]; account: CheckoutAccount | null }) {
  const isClient = useIsClient();
  const cart = useCart();
  const savedRaw = useStored(SAVED);
  // Lives up here: placing the order empties the bag, which swaps the form for
  // the empty state, and the hand-off has to outlast that.
  const handoff = usePaymentHandoff();

  // The bag lives in the browser, so the first paint can't know what's in it.
  // Hold a quiet skeleton rather than flash "your bag is empty".
  if (!isClient) return <CheckoutSkeleton />;

  // Signed in: the account's addresses we deliver to. Otherwise, this device's saved details.
  const addresses = account?.addresses.filter((a) => destinations.some((d) => d.code === a.countryCode)) ?? [];
  const saved = account ? (addresses[0] ? fromAddress(addresses[0], account.email) : { email: account.email }) : savedRaw ? (JSON.parse(savedRaw) as Partial<Details>) : null;
  return (
    <>
      {handoff.overlay}
      {cart.lines.length === 0 ? <EmptyBag /> : <Checkout destinations={destinations} saved={saved} account={account} addresses={addresses} onPay={handoff.go} />}
    </>
  );
}

function Checkout({
  destinations,
  saved: initial,
  account,
  addresses,
  onPay,
}: {
  destinations: Destination[];
  saved: Partial<Details> | null;
  account: CheckoutAccount | null;
  addresses: SavedAddress[];
  onPay: ReturnType<typeof usePaymentHandoff>["go"];
}) {
  const cart = useCart();
  const { format, currency, setCurrency } = useCurrency();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? "new");
  const picked = addresses.find((a) => a.id === addressId);
  const saved = picked && account ? fromAddress(picked, account.email) : addressId === "new" && account ? { email: account.email } : initial;
  const [saveAddress, setSaveAddress] = useState(true);

  const [country, setCountry] = useState(() => {
    const fallback = currency === "NGN" ? "NG" : "US";
    const geo = readGeo();
    const want = saved?.country ?? (geo && destinations.some((d) => d.code === geo) ? geo : fallback);
    return destinations.some((d) => d.code === want) ? want : (destinations[0]?.code ?? fallback);
  });
  // Checkout prices in the delivery country's currency, as the leading stores
  // do: Nigeria pays in naira, everywhere else in dollars. Aligned once on
  // arrival and on every country change; "Pay in …" below overrides it.
  function chooseCountry(code: string) {
    setCountry(code);
    setRateId(undefined);
    setCurrency(currencyForCountry(code));
  }
  useEffect(() => {
    setCurrency(currencyForCountry(country));
    // Arrival only: later changes go through chooseCountry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const destination = destinations.find((d) => d.code === country);
  const options = useMemo(() => destination?.options.filter((o) => o.currency === currency) ?? [], [destination, currency]);
  const [chosenRate, setRateId] = useState<string>();
  const rate = options.find((o) => o.id === chosenRate) ?? options[0];

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [adjusted, setAdjusted] = useState<string[]>([]);
  const [remember, setRemember] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const shipping = rate?.amount ?? 0;
  const total = cart.total + shipping;

  function onBlur(e: React.FocusEvent<HTMLFormElement>) {
    const el = e.target as unknown as HTMLInputElement;
    if (!el.name || !(el.name in REQUIRED) || !el.value) return;
    const msg = validate(el.name, el.value);
    setErrors((prev) => withError(prev, el.name, msg));
  }

  function onInput(e: React.FormEvent<HTMLFormElement>) {
    const name = (e.target as unknown as HTMLInputElement).name;
    if (errors[name]) setErrors((prev) => withError(prev, name, undefined));
  }

  /** Brings the bag in line with what's actually left, and says what changed. */
  function reconcile(shortages: Shortage[]) {
    const notes: string[] = [];
    for (const s of shortages) {
      const line = cart.lines.find((l) => l.sku === s.sku);
      if (!line) continue;
      if (s.available <= 0) {
        cart.remove(s.sku);
        notes.push(`${line.product.name} in ${line.size} sold out, so we took it out of your bag.`);
      } else {
        cart.setQty(s.sku, s.available);
        notes.push(`Only ${s.available} ${line.product.name} in ${line.size} left, so we updated your bag.`);
      }
    }
    setAdjusted(notes);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;

    const next: Record<string, string> = {};
    for (const name of Object.keys(REQUIRED)) {
      const msg = validate(name, data[name] ?? "");
      if (msg) next[name] = msg;
    }
    if (!rate) next.rateId = "We don't deliver to this country in this currency yet.";
    setErrors(next);
    setFormError(undefined);
    setAdjusted([]);
    const first = Object.keys(next)[0];
    if (first) return document.getElementById(first)?.focus();

    startTransition(async () => {
      const res = await placeOrder({
        email: data.email,
        phone: data.phone,
        firstName: data.firstName,
        lastName: data.lastName,
        address1: data.address1,
        address2: data.address2,
        city: data.city,
        region: data.region,
        postal: data.postal,
        country,
        rateId: rate!.id,
        currency,
        promo: cart.promo?.code,
        marketing,
        saveAddress: !!account && addressId === "new" && saveAddress,
        lines: cart.lines.map((l) => ({ sku: l.sku, qty: l.qty })),
      });

      if (!res.ok) {
        setFormError(res.error);
        if (res.fields) {
          setErrors(res.fields);
          if (res.fields.promo) cart.clearPromo();
          const f = Object.keys(res.fields)[0];
          document.getElementById(f)?.focus();
        }
        if (res.shortages) reconcile(res.shortages);
        document.getElementById("checkout-alert")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        return;
      }

      if (remember) {
        const keep: Details = {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          address1: data.address1,
          address2: data.address2 ?? "",
          city: data.city,
          region: data.region,
          postal: data.postal ?? "",
          phone: data.phone,
          country,
        };
        writeStored(SAVED, JSON.stringify(keep));
      } else {
        localStorage.removeItem(SAVED);
      }
      // Captured before the bag empties, so the hand-off shows what's being paid.
      const amount = format(total);
      cart.clear();
      // A hosted payment page is a full navigation; the order page is ours.
      if (res.payUrl) onPay({ url: res.payUrl, amount, code: res.code });
      else router.push(`/order/${res.code}`);
    });
  }

  const summary = (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        <AnimatePresence initial={false}>
          {cart.lines.map((l) => (
            <motion.li
              key={l.sku}
              layout
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="flex items-center gap-4"
            >
              <div className="relative aspect-[4/5] w-16 shrink-0 bg-sand-2">
                <Image src={l.product.images[0].src} alt="" fill sizes="64px" className="object-contain p-1" />
                <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-ink font-mono text-[10px] text-sand">{l.qty}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{l.product.name}</p>
                <p className="text-[12px] text-stone">
                  {l.product.colour.name} · Size {l.size}
                </p>
              </div>
              <span className="font-mono text-[13px]">{format(l.product.price[currency] * l.qty)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="border-t border-ink/10 pt-5">
        <PromoField />
      </div>
      <dl className="space-y-2.5 border-t border-ink/10 pt-5 text-[14px]">
        <Row label="Subtotal" value={format(cart.subtotal)} />
        {cart.promo && <Row label={`Discount · ${cart.promo.code}`} value={`−${format(cart.discount)}`} accent />}
        <Row label={rate ? `Shipping · ${rate.name}` : "Shipping"} value={rate ? format(shipping) : "—"} />
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-4">
          <dt className="text-[15px] font-medium">Total</dt>
          <dd className="flex items-baseline gap-2">
            <span className="font-mono text-[11px] text-stone">{currency}</span>
            <Ticker value={format(total)} className="font-mono text-[22px] font-medium" />
          </dd>
        </div>
      </dl>
    </div>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      {/* Mobile: the total is always visible; the detail is one tap away. */}
      <div className="border-y border-ink/10 lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          aria-expanded={summaryOpen}
          aria-controls="mobile-summary"
          className="flex h-14 w-full items-center justify-between text-[14px]"
        >
          <span className="flex items-center gap-2">
            {summaryOpen ? "Hide" : "Show"} order summary
            <ChevronDown className={cn("size-4 transition-transform duration-300", summaryOpen && "rotate-180")} />
          </span>
          <Ticker value={format(total)} className="font-mono" />
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div
              id="mobile-summary"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="pb-6 pt-2">{summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form onSubmit={onSubmit} onBlur={onBlur} onInput={onInput} noValidate className="flex flex-col gap-12 lg:gap-14">
        <div id="checkout-alert" aria-live="assertive" className="empty:hidden">
          <AnimatePresence>
            {(formError || adjusted.length > 0) && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="border-l-2 border-danger bg-danger/5 px-5 py-4 text-[14px]"
              >
                {formError && <p className="font-medium">{formError}</p>}
                {adjusted.length > 0 && (
                  <ul className="mt-2 space-y-1 text-stone">
                    {adjusted.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                    <li className="pt-1 text-ink">Review your bag, then place your order again.</li>
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Section n="01" title="Contact" delay={0}>
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            defaultValue={saved?.email}
            error={errors.email}
            hint={account ? "Signed in. Your order code and delivery updates go here." : "Your order code and delivery updates go here. No account needed."}
          />
          {!account && (
            <p className="text-[13px] text-stone">
              Have an account?{" "}
              <Link href="/account/sign-in?next=/checkout" className="text-ink underline underline-offset-4">
                Sign in
              </Link>{" "}
              to use a saved address.
            </p>
          )}
          <Check label="Email me when the next drop lands" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
        </Section>

        <Section n="02" title="Delivery" delay={0.06}>
          {addresses.length > 0 && (
            <Select
              id="savedAddress"
              label="Deliver to"
              value={addressId}
              onChange={(e) => {
                setAddressId(e.target.value);
                const a = addresses.find((x) => x.id === e.target.value);
                if (a && a.countryCode !== country) chooseCountry(a.countryCode);
              }}
            >
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.firstName} {a.lastName}, {a.line1}, {a.city}
                </option>
              ))}
              <option value="new">A new address</option>
            </Select>
          )}
          <div key={addressId} className="contents">
          <Select
            id="country"
            label="Country"
            autoComplete="country"
            value={country}
            onChange={(e) => chooseCountry(e.target.value)}
          >
            {destinations.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Field id="firstName" label="First name" autoComplete="given-name" defaultValue={saved?.firstName} error={errors.firstName} />
            <Field id="lastName" label="Last name" autoComplete="family-name" defaultValue={saved?.lastName} error={errors.lastName} />
          </div>
          <Field id="address1" label="Street address" autoComplete="address-line1" defaultValue={saved?.address1} error={errors.address1} />
          <Field id="address2" label="Apartment, suite, etc. (optional)" autoComplete="address-line2" defaultValue={saved?.address2} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <Field id="city" label="City" autoComplete="address-level2" defaultValue={saved?.city} error={errors.city} />
            <Field id="region" label={regionLabel(country)} autoComplete="address-level1" defaultValue={saved?.region} error={errors.region} />
            <Field id="postal" label={postalLabel(country)} autoComplete="postal-code" defaultValue={saved?.postal} className="col-span-2 sm:col-span-1" />
          </div>
          <Field id="phone" label="Phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={saved?.phone} error={errors.phone} hint="Only for the courier, on delivery day." />
          </div>
          {account && addressId === "new" && (
            <Check label="Save this address to my account" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
          )}
        </Section>

        <Section n="03" title="Shipping" delay={0.12}>
          {options.length === 0 ? (
            <p id="rateId" tabIndex={-1} className="border border-dashed border-ink/20 p-4 text-[14px] text-stone">
              We don’t deliver to {destination?.name ?? "this country"} in {currency} yet. Switch currency from the menu, or{" "}
              <a href="/contact" className="underline underline-offset-4">
                ask us
              </a>
              .
            </p>
          ) : (
            <div role="radiogroup" aria-label="Delivery option" className="flex flex-col gap-3">
              {options.map((o) => {
                const on = o.id === rate?.id;
                return (
                  <label
                    key={o.id}
                    className={cn(
                      "relative flex min-h-16 cursor-pointer items-center gap-4 border px-4 py-3 transition-colors duration-300",
                      on ? "border-ink" : "border-ink/15 hover:border-ink/40",
                    )}
                  >
                    <input type="radio" name="rateId" value={o.id} checked={on} onChange={() => setRateId(o.id)} className="sr-only" />
                    <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", on ? "border-ink" : "border-ink/30")}>
                      {on && <motion.span layoutId="rate-dot" className="size-2 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
                    </span>
                    <span className="flex-1">
                      <span className="block text-[14px] font-medium">{o.name}</span>
                      <span className="block text-[13px] text-stone">{arrival(o.minDays, o.maxDays)}</span>
                    </span>
                    <span className="font-mono text-[13px]">{format(o.amount)}</span>
                  </label>
                );
              })}
              {errors.rateId && <p className="text-[12px] text-danger">{errors.rateId}</p>}
            </div>
          )}
        </Section>

        <Section n="04" title="Payment" delay={0.18}>
          <div className="flex items-start gap-4 bg-sand-2 p-5 text-[14px]">
            <LockIcon className="mt-0.5 size-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">Pay on our partner’s secure page</p>
              <p className="text-stone">
                Card, bank transfer or wallet. We hold your pieces for 30 minutes while you pay, and you come straight back here after.
              </p>
            </div>
          </div>
          {!account && <Check label="Save my details on this device for next time" checked={remember} onChange={(e) => setRemember(e.target.checked)} />}
        </Section>

        <div className="flex flex-col gap-3">
          <Button type="submit" size="lg" disabled={pending || !rate} className="w-full justify-between" aria-busy={pending}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={pending ? "pending" : "idle"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
              >
                {pending ? "Holding your pieces…" : `Pay ${format(total)}`}
              </motion.span>
            </AnimatePresence>
            {pending ? <Spinner /> : <ArrowRight />}
            {pending && !reduce && <span className="absolute inset-y-0 -left-1/3 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/15 to-transparent" />}
          </Button>
          {CURRENCIES.filter((c) => c !== currency).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCurrency(c);
                setRateId(undefined);
              }}
              className="mx-auto min-h-11 text-[13px] text-stone underline decoration-ink/20 underline-offset-4 hover:text-ink"
            >
              Pay in {c === "NGN" ? "naira (NGN)" : "US dollars (USD)"} instead
            </button>
          ))}
          <p className="text-center text-[12px] text-stone">
            By continuing you agree to our{" "}
            <a href="/terms" className="underline underline-offset-4">
              terms
            </a>{" "}
            and{" "}
            <a href="/privacy" className="underline underline-offset-4">
              privacy policy
            </a>
            .
          </p>
        </div>
      </form>

      <aside className="hidden lg:block">
        <div className="sticky top-[104px] bg-sand-2/60 p-8">
          <p className="eyebrow mb-6 text-stone">Order summary</p>
          {summary}
        </div>
      </aside>
    </div>
  );
}

function withError(errors: Record<string, string>, name: string, msg: string | undefined) {
  const next = { ...errors };
  if (msg) next[name] = msg;
  else delete next[name];
  return next;
}

const arrival = (minDays: number, maxDays: number) => `Est. ${arrivalWindow(minDays, maxDays)}`;

const regionLabel = (c: string) => (c === "US" ? "State" : c === "CA" ? "Province" : c === "NG" ? "State" : "Region / county");
const postalLabel = (c: string) => (c === "US" ? "ZIP code" : c === "NG" ? "Postcode (optional)" : "Postcode");

function Section({ n, title, delay, children }: { n: string; title: string; delay: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.fieldset
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className="flex flex-col gap-4"
    >
      <legend className="mb-4 flex w-full items-baseline gap-4 border-b border-ink/10 pb-3">
        <span className="font-mono text-[12px] text-stone">{n}</span>
        <span className="display text-[28px] sm:text-[32px]">{title}</span>
      </legend>
      {children}
    </motion.fieldset>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", accent && "text-verdigris-deep")}>
      <dt className={accent ? "" : "text-stone"}>{label}</dt>
      <dd className="font-mono">
        <Ticker value={value} />
      </dd>
    </div>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-[1.5px] border-sand/30 border-t-sand" />;
}

function EmptyBag() {
  return (
    <div className="flex flex-col items-center gap-6 py-28 text-center">
      <p className="display text-[44px]">Your bag is empty.</p>
      <p className="max-w-sm text-stone">Pieces you add stay in your bag on this device until you’re ready.</p>
      <ButtonLink href="/shop" size="lg">
        Shop the collection <ArrowRight />
      </ButtonLink>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      <div className="flex flex-col gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="h-9 w-40 bg-sand-2" />
            <div className="h-12 bg-sand-2/70" />
            <div className="h-12 bg-sand-2/70" />
          </div>
        ))}
      </div>
      <div className="hidden h-96 bg-sand-2/60 lg:block" />
    </div>
  );
}
