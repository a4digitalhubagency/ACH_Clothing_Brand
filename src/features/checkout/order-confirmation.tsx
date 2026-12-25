"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { ArrowRight, Button, ButtonLink } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { useCart } from "@/features/cart/cart-context";
import { payForOrder, requestOrderLink } from "@/features/orders/actions";
import { cn } from "@/lib/cn";
import { CONTACT_EMAIL } from "@/lib/market";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { usePaymentHandoff } from "@/features/payments/handoff";

// The page a buyer comes back to: after paying, from the email, a week later
// asking "where is it?". It answers that question first, in one line, then
// shows the detail. Amounts arrive pre-formatted in the order's own currency,
// whatever currency the visitor is browsing in now.

export type OrderViewModel = {
  code: string;
  status: "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";
  email: string;
  createdAt: string;
  paidAt: string | null;
  holdUntil: string | null;
  name: string;
  address: string;
  shippingMethod: string | null;
  trackingUrl: string | null;
  trackingNumber: string | null;
  lines: Array<{ sku: string; slug: string | null; name: string; size: string; colour: string; qty: number; image: string | null; total: string }>;
  subtotal: string;
  discount: string | null;
  shipping: string;
  /** GST/HST, when the order was delivered in Canada. */
  tax: { label: string; amount: string } | null;
  total: string;
  currency: string;
  /** Placed as a guest: offer an account so it's easy to find later. */
  guest: boolean;
};

const STEPS = ["Placed", "Paid", "Packed", "Shipped", "Delivered"] as const;
const STEP_OF: Partial<Record<OrderViewModel["status"], number>> = { PENDING_PAYMENT: 0, PAID: 1, PROCESSING: 2, SHIPPED: 3, DELIVERED: 4 };

export type Notice = "returned" | "declined";

export function OrderView({ order, notice }: { order: OrderViewModel; notice?: Notice }) {
  const remaining = useCountdown(order.status === "PENDING_PAYMENT" ? order.holdUntil : null);
  const pending = order.status === "PENDING_PAYMENT";
  // Back from the payment page but the webhook hasn't landed yet: say so and
  // watch for it, rather than show "pay" to someone who just paid.
  const confirming = pending && notice === "returned";
  const waited = useConfirmPolling(confirming);
  const expired = order.status === "CANCELLED" || (pending && remaining === 0 && !confirming);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-24">
      {/* Phones lead with the answer; the still life is for wide screens. */}
      <div className="hidden lg:sticky lg:top-[150px] lg:block">
        <StillLife lines={order.lines} dim={expired} />
      </div>

      <div className="flex flex-col gap-12">
        {notice === "declined" && pending && !expired && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-l-2 border-[#e2766e] bg-white/5 px-5 py-4 text-[14px]"
          >
            That payment didn’t go through and nothing was charged. Your pieces are still held, so try again or use another way to pay.{" "}
            <MoneyLeftHelp code={order.code} />
          </motion.p>
        )}

        <Headline order={order} remaining={remaining} expired={expired} confirming={confirming} waited={waited} />

        {pending && !expired && !confirming && <PayButton code={order.code} total={order.total} />}

        {!expired && order.status !== "REFUNDED" && <Timeline step={STEP_OF[order.status] ?? 0} reaching={confirming && waited < POLL_FOR_MS} />}

        <Items order={order} />

        <div className="grid gap-8 border-t border-sand/10 pt-8 text-[14px] sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-3 text-mist">Delivering to</p>
            <p>{order.name}</p>
            <p className="text-mist">{order.address}</p>
          </div>
          <div>
            <p className="eyebrow mb-3 text-mist">Method</p>
            <p>{order.shippingMethod ?? "Standard"}</p>
            {order.trackingUrl ? (
              <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-verdigris underline underline-offset-4">
                Track {order.trackingNumber ?? "parcel"}
              </a>
            ) : (
              <p className="text-mist">Tracking appears here once it ships.</p>
            )}
          </div>
        </div>

        {order.guest && order.status !== "PENDING_PAYMENT" && order.status !== "CANCELLED" && (
          <div className="flex flex-col gap-3 border-t border-sand/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-sm text-[14px] text-mist">Create an account to see this order and every future one in one place. No password, just your email.</p>
            <ButtonLink href={`/account/sign-in?email=${encodeURIComponent(order.email)}`} variant="ghost-light" className="self-start">
              Create an account <ArrowRight />
            </ButtonLink>
          </div>
        )}

        <div className="flex flex-col gap-4 border-t border-sand/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-sm text-[13px] text-mist">
            Questions about this order?{" "}
            <a href={helpMail(order.code, "Question about order")} className="text-sand underline decoration-sand/30 underline-offset-4 hover:decoration-sand">
              Write to us
            </a>{" "}
            and quote <span className="font-mono text-sand">{order.code}</span>. A person replies.
          </p>
          {expired ? <RebuildBag lines={order.lines} /> : (
            <ButtonLink href="/shop" variant="ghost-light" className="self-start">
              Keep browsing <ArrowRight />
            </ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}

function Headline({
  order,
  remaining,
  expired,
  confirming,
  waited,
}: {
  order: OrderViewModel;
  remaining: number | null;
  expired: boolean;
  confirming: boolean;
  /** How long this page has been waiting for the payment to confirm, in ms. */
  waited: number;
}) {
  const reduce = useReducedMotion();
  let eyebrow: React.ReactNode;
  let title: string;
  let body: React.ReactNode;

  if (confirming) {
    // Still checking: a spinner. Past the window it has stopped, so no spinner.
    eyebrow =
      waited >= POLL_FOR_MS ? (
        "Awaiting confirmation"
      ) : (
        <>
          <span className="size-3 animate-spin rounded-full border-[1.5px] border-verdigris/30 border-t-verdigris" /> Confirming payment
        </>
      );
    // The words follow the wait: cards clear in seconds, bank transfers can
    // take minutes, and past ten minutes the email is the better messenger.
    if (waited >= POLL_FOR_MS) {
      title = "We’ll take it from here.";
      body = (
        <>
          Your payment hasn’t been confirmed yet. You can close this page: the moment it lands, your receipt goes to{" "}
          <span className="text-sand">{order.email}</span>. Please don’t pay again. <MoneyLeftHelp code={order.code} />
        </>
      );
    } else if (waited >= 30_000) {
      title = "Still confirming.";
      body = "Bank transfers can take a few minutes to arrive. If you’ve paid, please don’t pay again; this page updates by itself.";
    } else {
      title = "Confirming your payment…";
      body = "This takes a few seconds. Stay here; the page updates the moment it clears.";
    }
  } else if (expired) {
    eyebrow = "Hold ended";
    title = "These pieces went back on the rail.";
    body = "Payment didn’t come through in time, so nothing was charged and the stock was released. If they’re still there, you can put them straight back in your bag.";
  } else if (order.status === "PENDING_PAYMENT") {
    eyebrow = (
      <>
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-verdigris opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-verdigris" />
        </span>
        Held for you · {remaining == null ? "—" : clock(remaining)}
      </>
    );
    title = "Your pieces are set aside.";
    body = (
      <>
        Nobody else can buy them while you pay. Payment opens on our partner’s secure page, and a receipt goes to{" "}
        <span className="text-sand">{order.email}</span> the moment it clears.
      </>
    );
  } else if (order.status === "REFUNDED") {
    eyebrow = "Refunded";
    title = "Your refund is on its way.";
    body = "It goes back to the way you paid. Your bank may take a few business days to show it.";
  } else if (order.status === "SHIPPED") {
    eyebrow = (
      <>
        <CheckIcon className="size-4" /> On its way
      </>
    );
    title = "It’s with the courier.";
    body = "Follow it with the tracking link below. Someone needs to be in to sign for it.";
  } else if (order.status === "DELIVERED") {
    eyebrow = (
      <>
        <CheckIcon className="size-4" /> Delivered
      </>
    );
    title = "Wear it well.";
    body = "If anything isn’t right, write to us and quote your order code.";
  } else {
    eyebrow = "Order confirmed";
    title = "It’s yours.";
    body = (
      <>
        A receipt is on its way to <span className="text-sand">{order.email}</span>. We’ll write again when it ships.
      </>
    );
  }

  const paid = order.status === "PAID" || order.status === "PROCESSING";
  return (
    <div>
      {paid && <Seal />}
      <p className={cn("eyebrow flex items-center gap-2", expired ? "text-mist" : "text-verdigris")}>{eyebrow}</p>
      <h1 className="display mt-5 text-[clamp(44px,5.6vw,84px)] leading-[0.95]">{title}</h1>
      <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-mist">{body}</p>
      <div className="mt-8">
        <p className="eyebrow text-mist">Order code</p>
        <motion.p
          initial={reduce ? false : { opacity: 0, letterSpacing: "0.45em" }}
          animate={{ opacity: 1, letterSpacing: "0.12em" }}
          transition={{ delay: 0.5, duration: 1.2, ease: EASE }}
          className="mt-2 font-mono text-[clamp(26px,3.4vw,44px)] font-medium"
        >
          {order.code}
        </motion.p>
      </div>
    </div>
  );
}

/** `reaching`: waiting on the next step (payment confirming), so the line toward it is live. */
/** The moment it's paid: a ring closes and a check is drawn. Every screen size, so phones get it too. */
function Seal() {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration: number) =>
    reduce ? { initial: false as const } : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { delay, duration, ease: EASE } };
  return (
    <motion.div
      initial={reduce ? false : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ ...SPRING.land, delay: 0.1 }}
      className="mb-8 size-14 text-verdigris"
      aria-hidden
    >
      <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" className="size-full -rotate-90">
        <motion.circle cx="28" cy="28" r="27" strokeWidth="1" {...draw(0.15, DURATION.enter)} />
      </svg>
      <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="-mt-14 size-full">
        <motion.path d="M19 28.5l6 6 12-13" {...draw(0.6, DURATION.base)} />
      </svg>
    </motion.div>
  );
}

function Timeline({ step, reaching = false }: { step: number; reaching?: boolean }) {
  const reduce = useReducedMotion();
  const seg = 100 / (STEPS.length - 1);
  const pct = step * seg;
  return (
    <div aria-label={`Progress: ${STEPS[step]}`}>
      <div className="relative h-px bg-sand/15">
        <motion.div
          className="absolute inset-y-0 left-0 bg-verdigris"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ delay: 0.4, duration: 1.4, ease: EASE }}
        />
        {reaching && (
          <span className="absolute -inset-y-px overflow-hidden" style={{ left: `${pct}%`, width: `${seg}%` }} aria-hidden>
            <span className="absolute inset-y-0 w-2/5 rounded-full animate-travel bg-gradient-to-r from-transparent via-verdigris to-transparent motion-reduce:hidden" />
          </span>
        )}
      </div>
      <ol className="mt-4 grid grid-cols-5 text-[10px] uppercase tracking-[0.14em] sm:text-[11px]">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("flex flex-col gap-2", i === 0 ? "items-start" : i === STEPS.length - 1 ? "items-end" : "items-center", i <= step ? "text-sand" : "text-mist")}>
            <span className={cn("relative -mt-[21px] size-[9px] rounded-full border", i <= step ? "border-verdigris bg-verdigris" : reaching && i === step + 1 ? "border-verdigris bg-chocolate" : "border-sand/30 bg-chocolate")}>
              {reaching && i === step + 1 && <span className="absolute -inset-px animate-pin-ping rounded-full bg-verdigris motion-reduce:hidden" />}
            </span>
            {/* Five labels don't fit a phone; it names where the order is now. */}
            <span className={cn(i !== step && "hidden sm:inline")}>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Items({ order }: { order: OrderViewModel }) {
  return (
    <div className="border-t border-sand/10 pt-8">
      <ul className="flex flex-col gap-4">
        {order.lines.map((l, i) => (
          <motion.li
            key={l.sku}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.08, duration: 0.6, ease: EASE }}
            className="flex items-center gap-4"
          >
            <div className="relative aspect-[4/5] w-14 shrink-0 bg-sand-2">
              {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-contain p-1" />}
            </div>
            <p className="flex-1 text-[14px]">
              {l.name}
              <span className="block text-[12px] text-mist">
                {l.colour} · Size {l.size} · ×{l.qty}
              </span>
            </p>
            <span className="font-mono text-[13px]">{l.total}</span>
          </motion.li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2 border-t border-sand/10 pt-5 text-[14px]">
        <div className="flex justify-between text-mist">
          <dt>Subtotal</dt>
          <dd className="font-mono">{order.subtotal}</dd>
        </div>
        {order.discount && (
          <div className="flex justify-between text-verdigris">
            <dt>Discount</dt>
            <dd className="font-mono">−{order.discount}</dd>
          </div>
        )}
        <div className="flex justify-between text-mist">
          <dt>Shipping</dt>
          <dd className="font-mono">{order.shipping}</dd>
        </div>
        {order.tax && (
          <div className="flex justify-between text-mist">
            <dt>{order.tax.label}</dt>
            <dd className="font-mono">{order.tax.amount}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-sand/10 pt-3 text-[16px] font-medium">
          <dt>{order.status === "PENDING_PAYMENT" || order.status === "CANCELLED" ? "Total" : "Total paid"}</dt>
          <dd className="font-mono">
            <span className="mr-2 text-[11px] text-mist">{order.currency}</span>
            {order.total}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function RebuildBag({ lines }: { lines: OrderViewModel["lines"] }) {
  const cart = useCart();
  const [done, setDone] = useState(false);
  const usable = lines.filter((l) => l.slug);
  if (usable.length === 0) return null;
  return (
    <Button
      variant="light"
      onClick={() => {
        for (const l of usable) cart.add({ sku: l.sku, slug: l.slug!, size: l.size, qty: l.qty });
        setDone(true);
        cart.open();
      }}
      className="self-start"
    >
      {done ? "Back in your bag" : "Put them back in my bag"} {done ? <CheckIcon className="size-4" /> : <ArrowRight />}
    </Button>
  );
}

/** The pieces themselves, laid out like a shop window: the first large, the rest tucked in front. */
function StillLife({ lines, dim }: { lines: OrderViewModel["lines"]; dim: boolean }) {
  const reduce = useReducedMotion();
  const shots = lines.filter((l) => l.image).slice(0, 3);
  if (shots.length === 0) return null;
  const [lead, ...rest] = shots;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: dim ? 0.5 : 1, y: 0 }}
      transition={{ duration: 1.1, ease: EASE }}
      className={cn("relative aspect-[4/5] bg-chocolate-2", dim && "grayscale")}
    >
      <motion.div
        initial={reduce ? false : { scale: 1.06 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.8, ease: EASE }}
        className="absolute inset-0"
      >
        <Image src={lead.image!} alt="" fill sizes="(min-width: 1024px) 40vw, 0px" className="object-contain p-[12%]" loading="eager" />
      </motion.div>
      {rest.map((l, i) => (
        <motion.div
          key={l.sku}
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 + i * 0.12, duration: 0.9, ease: EASE }}
          className="absolute bottom-5 aspect-[4/5] w-[26%] bg-sand-2 shadow-[0_24px_48px_rgb(0_0_0/0.35)]"
          style={{ right: `${5 + i * 28}%` }}
        >
          <Image src={l.image!} alt="" fill sizes="160px" className="object-contain p-2" />
        </motion.div>
      ))}
      <p className="absolute left-5 top-5 font-mono text-[11px] uppercase tracking-[0.14em] text-mist">
        {lines.reduce((n, l) => n + l.qty, 0)} {lines.reduce((n, l) => n + l.qty, 0) === 1 ? "piece" : "pieces"}
      </p>
    </motion.div>
  );
}

function PayButton({ code, total }: { code: string; total: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const handoff = usePaymentHandoff();
  return (
    <div className="flex flex-col gap-3">
      {handoff.overlay}
      <Button
        variant="light"
        size="lg"
        disabled={pending}
        aria-busy={pending}
        onClick={() =>
          start(async () => {
            setError(undefined);
            const res = await payForOrder(code);
            if (res.ok) handoff.go({ url: res.url, amount: total, code, processor: res.processor });
            else setError(res.error);
          })
        }
        className="w-full justify-between sm:w-auto sm:self-start"
      >
        {pending ? "Opening secure payment…" : `Pay ${total}`} <ArrowRight />
      </Button>
      {error && (
        <p role="alert" className="text-[13px] text-[#f0a49e]">
          {error}
        </p>
      )}
    </div>
  );
}

/** "Email me a link" for a locked order. */
export function OrderLinkForm({ code }: { code: string }) {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  if (sent)
    return (
      <motion.p role="status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 text-[14px] text-verdigris">
        <CheckIcon className="size-4" /> If that’s the email on the order, a link is on its way.
      </motion.p>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        start(async () => {
          const res = await requestOrderLink(code, email);
          if (res.ok) setSent(true);
          else setError(res.error);
        });
      }}
      className="flex w-full max-w-md flex-col gap-2 text-left"
    >
      <label htmlFor="order-email" className="text-[13px] text-mist">
        Email on the order
      </label>
      <div className={cn("flex border-b transition-colors", error ? "border-[#e2766e]" : "border-sand/30 focus-within:border-sand")}>
        <input
          id="order-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={!!error}
          onChange={() => setError(undefined)}
          className="min-w-0 flex-1 bg-transparent py-4 text-[16px] text-sand placeholder:text-sand/65 focus:outline-none"
        />
        <button type="submit" disabled={pending} className="min-h-12 pl-4 text-[14px] font-medium text-sand disabled:opacity-50">
          {pending ? "Sending…" : "Email me a link"}
        </button>
      </div>
      {error && <p className="text-[12px] text-[#f0a49e]">{error}</p>}
    </form>
  );
}

/** How long to keep checking; a bank transfer can take minutes to clear. */
const POLL_FOR_MS = 10 * 60_000;

/** Quick at first (cards), then easing off: every 2s, then 5s, then 15s. */
const pollDelay = (waited: number) => (waited < 30_000 ? 2000 : waited < 120_000 ? 5000 : 15_000);

/**
 * Re-reads the order while a payment is being confirmed, for up to ten
 * minutes. Pauses in a hidden tab and checks again the moment it's back.
 * Returns how long it has waited.
 */
function useConfirmPolling(active: boolean) {
  const router = useRouter();
  const [waited, setWaited] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (document.hidden) return; // resumes on visibilitychange
      const ms = Date.now() - start;
      setWaited(ms);
      router.refresh();
      if (ms < POLL_FOR_MS) timer = setTimeout(check, pollDelay(ms));
    };
    const onVisible = () => {
      if (document.hidden) return;
      clearTimeout(timer);
      check();
    };
    timer = setTimeout(check, pollDelay(0));
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, router]);
  return waited;
}

const helpMail = (code: string, subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${subject} ${code}`)}`;

/** One tap to a person, with the order code already in the subject. */
function MoneyLeftHelp({ code }: { code: string }) {
  return (
    <a href={helpMail(code, "Payment for order")} className="text-sand underline decoration-sand/30 underline-offset-4 hover:decoration-sand">
      Money left your account?
    </a>
  );
}

/** Seconds left until `until`, ticking each second; null before mount or without a deadline. */
function useCountdown(until: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!until) return;
    const end = new Date(until).getTime();
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until]);
  return left;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

