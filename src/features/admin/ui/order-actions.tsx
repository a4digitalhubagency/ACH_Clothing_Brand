"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import type { OrderStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/cn";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { useStored, writeStored } from "@/lib/use-stored";

import type { Label } from "@/features/shipping/shippo";

import { COURIERS, UNDO_MS } from "../constants";
import {
  markDelivered,
  markShipped,
  resolveAttention,
  undoDelivered,
  undoShipped,
} from "../order-actions";
import { LabelPanel } from "./label-panel";

type Toast =
  | { phase: "undo"; kind: "shipped" | "delivered"; eventId: string }
  | { phase: "done"; text: string }
  | { phase: "error"; text: string };

const LAST_COURIER = "ach:admin:courier";

/**
 * The one thing to do next, under the thumb. After an action the bar turns
 * into its receipt with Undo, and the customer hears nothing until the
 * window has passed.
 */
export function OrderActions({
  code,
  status,
  firstName,
  shippo = false,
}: {
  code: string;
  status: OrderStatus;
  firstName: string;
  /** Shippo is set up: labels can be bought from the sheet. */
  shippo?: boolean;
}) {
  const [shown, setShown] = useOptimistic(status);
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const later = (ms: number, fn: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };

  function opened(kind: "shipped" | "delivered", eventId: string) {
    // A short tap in the hand on Android; iOS browsers ignore it.
    navigator.vibrate?.(12);
    setToast({ phase: "undo", kind, eventId });
    later(UNDO_MS, () => {
      if (kind === "shipped") {
        setToast({ phase: "done", text: `${firstName} has been emailed.` });
        later(2600, () => setToast(null));
      } else setToast(null);
    });
  }

  function failed(text: string) {
    setToast({ phase: "error", text });
    later(5000, () => setToast(null));
  }

  const deliver = () =>
    start(async () => {
      setShown("DELIVERED");
      const r = await markDelivered(code);
      if (r.ok) opened("delivered", r.eventId);
      else failed(r.error);
    });

  const undo = (t: Extract<Toast, { phase: "undo" }>) =>
    start(async () => {
      clearTimeout(timer.current);
      setShown(t.kind === "shipped" ? "PAID" : "SHIPPED");
      const r =
        t.kind === "shipped"
          ? await undoShipped(code, t.eventId)
          : await undoDelivered(code, t.eventId);
      if (r.ok) {
        setToast({
          phase: "done",
          text: t.kind === "shipped" ? "Undone. Nothing was sent." : "Undone.",
        });
        later(2200, () => setToast(null));
      } else failed(r.error);
    });

  const next = shown === "PAID" || shown === "PROCESSING" ? "ship" : shown === "SHIPPED" ? "deliver" : null;
  const action = next && {
    label: next === "ship" ? "Mark shipped" : "Mark delivered",
    note: next === "ship" ? "Packed? Hand it to the courier." : "Delivered? Close it off.",
  };
  const run = () => (next === "ship" ? setSheet(true) : deliver());

  if (!action && !toast) return null;

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-sand/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex min-h-[76px] max-w-5xl items-center px-5 py-3 sm:px-8">
          <AnimatePresence mode="wait" initial={false}>
            {toast ? (
              <ToastView
                key={`t-${toast.phase}`}
                toast={toast}
                firstName={firstName}
                onUndo={undo}
                busy={pending}
              />
            ) : action ? (
              <motion.div
                key="bar"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: DURATION.quick, ease: EASE }}
                className="flex w-full items-center justify-between gap-6"
              >
                <p className="hidden text-[14px] text-stone sm:block">
                  {action.note}
                </p>
                <Button
                  size="lg"
                  onClick={run}
                  disabled={pending}
                  className="w-full justify-between sm:w-auto sm:min-w-64"
                >
                  {action.label} <ArrowRight />
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <ShipSheet
        open={sheet}
        onClose={() => setSheet(false)}
        firstName={firstName}
        label={shippo ? code : null}
        onShip={async (input) => {
          let error: string | undefined;
          await new Promise<void>((resolve) =>
            start(async () => {
              setShown("SHIPPED");
              const r = await markShipped(code, input);
              if (r.ok) {
                setSheet(false);
                opened("shipped", r.eventId);
              } else error = r.error;
              resolve();
            }),
          );
          return error;
        }}
      />
    </>
  );
}

function ToastView({
  toast,
  firstName,
  onUndo,
  busy,
}: {
  toast: Toast;
  firstName: string;
  onUndo: (t: Extract<Toast, { phase: "undo" }>) => void;
  busy: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: DURATION.quick, ease: EASE }}
      role="status"
      className="relative flex w-full items-center justify-between gap-4"
    >
      {toast.phase === "undo" && (
        <>
          {/* The undo window, draining. */}
          <motion.span
            aria-hidden
            className="absolute -top-3 left-0 right-0 h-0.5 origin-left bg-chocolate"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: UNDO_MS / 1000, ease: "linear" }
            }
          />
          <div className="min-w-0">
            <p className="text-[15px] font-medium">
              {toast.kind === "shipped" ? "Marked shipped" : "Marked delivered"}
            </p>
            <p className="text-[13px] text-stone">
              {toast.kind === "shipped"
                ? `${firstName} is emailed in a few seconds.`
                : "No email for this one."}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => onUndo(toast)}
            disabled={busy}
            className="shrink-0"
          >
            Undo
          </Button>
        </>
      )}
      {toast.phase !== "undo" && (
        <p
          className={cn(
            "flex items-center gap-2.5 text-[15px]",
            toast.phase === "error" && "text-danger",
          )}
        >
          {toast.phase === "done" && (
            <span
              className="size-2 rounded-full bg-verdigris-deep"
              aria-hidden
            />
          )}
          {toast.text}
        </p>
      )}
    </motion.div>
  );
}

function ShipSheet({
  open,
  onClose,
  firstName,
  label,
  onShip,
}: {
  open: boolean;
  onClose: () => void;
  firstName: string;
  /** The order code, when labels can be bought for it. */
  label: string | null;
  onShip: (input: {
    carrier: string;
    trackingNumber: string;
    trackingUrl: string;
  }) => Promise<string | undefined>;
}) {
  const ref = useDialog<HTMLDivElement>(open, onClose);
  const reduce = useReducedMotion();
  const last = useStored(LAST_COURIER);
  const [picked, setPicked] = useState<string | null>(null);
  // Most shops use one courier: once one has been used, show just that, with "Change".
  const [browsing, setBrowsing] = useState(false);
  const [other, setOther] = useState("");
  const [number, setNumber] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [bought, setBought] = useState<Label | null>(null);

  const choice =
    picked ?? (last && COURIERS.some((c) => c.name === last) ? last : null);
  const courier = COURIERS.find((c) => c.name === choice);
  const carrier = bought ? bought.carrier : choice === "Other" ? other.trim() : (choice ?? "");
  // The link follows the number for couriers we know, until it's edited by hand.
  const autoLink =
    !bought && courier?.track && number.trim() ? courier.track(number.trim()) : "";
  const trackingUrl = link ?? autoLink;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!carrier) return setError("Choose the courier.");
    setBusy(true);
    setError(undefined);
    const err = await onShip({ carrier, trackingNumber: number, trackingUrl });
    setBusy(false);
    if (err) return setError(err);
    if (!bought && choice && choice !== "Other") writeStored(LAST_COURIER, choice);
    setNumber("");
    setLink(null);
    setBought(null);
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-chocolate/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION.quick }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ship-title"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0 } : { ...SPRING.snap }}
            className="relative max-h-[92svh] w-full overflow-y-auto bg-sand pb-[env(safe-area-inset-bottom)] sm:max-w-md"
          >
            <form
              onSubmit={submit}
              className="flex flex-col gap-6 p-6"
              noValidate
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="eyebrow text-stone">Hand over</p>
                  <h2
                    id="ship-title"
                    className="display mt-2 text-[34px] leading-none"
                  >
                    Mark shipped
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-2 -mt-1 grid size-11 place-items-center text-stone hover:text-ink"
                >
                  <CloseIcon className="size-5" />
                </button>
              </div>

              {label && (
                <LabelPanel
                  code={label}
                  onBought={(l) => {
                    setBought(l);
                    setNumber(l.trackingNumber ?? "");
                    setLink(l.trackingUrl);
                    setError(undefined);
                  }}
                />
              )}

              {bought ? null : choice && choice !== "Other" && !browsing ? (
                <div className="flex items-center justify-between border-y border-ink/10 py-3">
                  <div>
                    <p className="text-[13px] font-medium">Courier</p>
                    <p className="mt-0.5 text-[15px]">{choice}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBrowsing(true)}
                    className="min-h-11 text-[13px] underline underline-offset-4"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <fieldset>
                  <legend className="mb-2.5 text-[13px] font-medium">
                    Courier
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[...COURIERS.map((c) => c.name), "Other"].map((name) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={choice === name}
                        onClick={() => {
                          setPicked(name);
                          setBrowsing(false);
                          setLink(null);
                          setError(undefined);
                        }}
                        className={cn(
                          "h-12 border text-[14px] transition-colors",
                          choice === name
                            ? "border-ink bg-chocolate text-sand"
                            : "border-ink/15 hover:border-ink/40",
                        )}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  {choice === "Other" && (
                    <input
                      aria-label="Courier name"
                      placeholder="Courier name"
                      value={other}
                      onChange={(e) => setOther(e.target.value)}
                      className="mt-2 h-12 w-full border border-ink/15 bg-sand px-3 text-[16px] focus:border-ink focus:outline-none"
                    />
                  )}
                </fieldset>
              )}

              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-medium">
                  Tracking number{" "}
                  <span className="font-normal text-stone">· optional</span>
                </span>
                <input
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-12 w-full border border-ink/15 bg-sand px-3 font-mono text-[16px] tracking-[0.04em] focus:border-ink focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="flex items-baseline justify-between text-[13px] font-medium">
                  <span>
                    Tracking link{" "}
                    <span className="font-normal text-stone">· optional</span>
                  </span>
                  {trackingUrl && /^https:\/\//.test(trackingUrl) && (
                    <a
                      href={trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[12px] font-normal underline underline-offset-4"
                    >
                      Check it ↗
                    </a>
                  )}
                </span>
                <input
                  type="url"
                  inputMode="url"
                  value={trackingUrl}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://"
                  className="h-12 w-full border border-ink/15 bg-sand px-3 text-[14px] focus:border-ink focus:outline-none"
                />
                {courier?.track && (
                  <span className="text-[12px] text-stone">
                    Filled in from the number for {courier.name}.
                  </span>
                )}
              </label>

              {/* What the customer will see, before they see it. */}
              <div className="bg-sand-2 p-4">
                <p className="eyebrow text-[10px] text-stone">
                  {firstName} gets an email
                </p>
                <p className="display mt-2 text-[22px] leading-tight">
                  It’s on its way, {firstName}.
                </p>
                <p className="mt-1 text-[13px] text-stone">
                  {carrier || "Courier"}
                  {number.trim() && (
                    <span className="font-mono"> · {number.trim()}</span>
                  )}
                </p>
                <p className="mt-3 inline-block bg-chocolate px-3 py-1.5 text-[12px] text-sand">
                  {trackingUrl ? "Track your parcel" : "View your order"} →
                </p>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="text-[13px] text-danger"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <Button
                type="submit"
                size="lg"
                disabled={busy}
                aria-busy={busy}
                className="w-full justify-between"
              >
                {busy ? "Saving…" : `Mark shipped and email ${firstName}`}{" "}
                <ArrowRight />
              </Button>
              <p className="-mt-3 text-center text-[12px] text-stone">
                You’ll have 5 seconds to undo before the email goes.
              </p>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** A payment problem, until the owner says it's handled. */
export function AttentionBanner({
  code,
  problem,
}: {
  code: string;
  problem: string;
}) {
  const [hidden, setHidden] = useOptimistic(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <AnimatePresence initial={false}>
      {!hidden && (
        <motion.div
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: DURATION.base, ease: EASE }}
          className="overflow-hidden"
        >
          <div className="border-l-2 border-attention bg-attention/10 p-4">
            <p className="eyebrow flex items-center gap-2 text-[10px] text-attention-deep">
              <span
                className="size-1.5 rounded-full bg-attention"
                aria-hidden
              />{" "}
              Needs a look
            </p>
            <p className="mt-2 text-[14px] leading-relaxed">{problem}</p>
            <p className="mt-1 text-[12px] text-stone">
              Sort it with the customer or the payment provider, then mark it
              handled.
            </p>
            {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setHidden(true);
                  const r = await resolveAttention(code, "");
                  if (!r.ok) setError(r.error);
                })
              }
              className="mt-3 inline-flex min-h-11 items-center text-[13px] font-medium underline underline-offset-4"
            >
              Mark handled
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
