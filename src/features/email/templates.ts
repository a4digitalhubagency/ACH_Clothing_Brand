import "server-only";

import { env } from "@/lib/env";
import { formatMoney, type Currency } from "@/lib/money";

// Emails in the store's voice: short, specific, and nothing a person has to
// decode. One layout, plain HTML with inline styles (what mail clients
// actually render), and a text version of every message.

export type Email = { subject: string; html: string; text: string };

const INK = "#111111";
const SAND = "#f7f5f0";
const SAND_2 = "#eeebe4";
const STONE = "#5e5c58";
const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

export const absolute = (path: string) => (/^https?:/.test(path) ? path : `${env.APP_URL.replace(/\/$/, "")}${path}`);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout({ preheader, title, body, cta }: { preheader: string; title: string; body: string; cta?: { href: string; label: string } }) {
  const button = cta
    ? `<tr><td style="padding:8px 0 32px"><a href="${esc(cta.href)}" style="display:inline-block;background:${INK};color:${SAND};font:500 15px ${SANS};text-decoration:none;padding:16px 28px">${esc(cta.label)} &rarr;</a></td></tr>`
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap" rel="stylesheet"><title>${esc(title)}</title></head>
<body style="margin:0;background:${SAND};color:${INK}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SAND}"><tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:40px;font:400 26px ${SERIF};letter-spacing:0.18em">UPSCALE</td></tr>
<tr><td style="font:400 40px/1.05 ${SERIF};padding-bottom:20px">${esc(title)}</td></tr>
<tr><td style="font:400 15px/1.6 ${SANS};color:${INK}">${body}</td></tr>
${button}
<tr><td style="border-top:1px solid rgba(17,17,17,.12);padding-top:20px;font:400 12px/1.6 ${SANS};color:${STONE}">Upscale<br>Reply to this email and a person answers.</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (html: string) => `<p style="margin:0 0 20px">${html}</p>`;
const muted = (html: string) => `<p style="margin:0 0 20px;color:${STONE}">${html}</p>`;

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export type OrderForEmail = {
  code: string;
  firstName: string;
  currency: Currency;
  lines: Array<{ name: string; size: string; colour: string; quantity: number; lineTotal: number; imageUrl: string | null }>;
  subtotal: number;
  discount: number;
  shippingTotal: number;
  taxTotal: number;
  taxLabel: string | null;
  total: number;
  address: string;
  shippingMethod: string | null;
};

function receipt(o: OrderForEmail) {
  const m = (n: number) => formatMoney(n, o.currency);
  const rows = o.lines
    .map(
      (l) => `<tr>
<td width="64" style="padding:12px 0;vertical-align:middle">${l.imageUrl ? `<img src="${esc(absolute(l.imageUrl))}" width="56" height="70" alt="" style="display:block;background:${SAND_2};object-fit:contain">` : ""}</td>
<td style="padding:12px 12px;font:400 14px/1.4 ${SANS}">${esc(l.name)}<br><span style="color:${STONE};font-size:12px">${esc(l.colour)} &middot; Size ${esc(l.size)} &middot; &times;${l.quantity}</span></td>
<td align="right" style="padding:12px 0;font:400 13px ${MONO}">${m(l.lineTotal)}</td></tr>`,
    )
    .join("");
  const line = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:4px 0;font:${strong ? 500 : 400} ${strong ? 16 : 14}px ${SANS};color:${strong ? INK : STONE}">${label}</td><td align="right" style="padding:4px 0;font:${strong ? 500 : 400} ${strong ? 16 : 13}px ${MONO}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(17,17,17,.12);margin:8px 0 24px">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(17,17,17,.12);padding-top:12px;margin-bottom:28px">
${line("Subtotal", m(o.subtotal))}${o.discount ? line("Discount", `&minus;${m(o.discount)}`) : ""}${line("Shipping", m(o.shippingTotal))}${o.taxTotal ? line(esc(o.taxLabel ?? "Tax"), m(o.taxTotal)) : ""}${line("Total paid", `${o.currency} ${m(o.total)}`, true)}
</table>
<p style="margin:0 0 4px;font:500 11px ${MONO};letter-spacing:.2em;text-transform:uppercase;color:${STONE}">Delivering to</p>
<p style="margin:0 0 28px">${esc(o.address)}<br><span style="color:${STONE}">${esc(o.shippingMethod ?? "Standard")}</span></p>`;
}

function receiptText(o: OrderForEmail) {
  const m = (n: number) => formatMoney(n, o.currency);
  return [
    ...o.lines.map((l) => `${l.name} (${l.colour}, ${l.size}) x${l.quantity}  ${m(l.lineTotal)}`),
    "",
    `Subtotal ${m(o.subtotal)}`,
    ...(o.discount ? [`Discount -${m(o.discount)}`] : []),
    `Shipping ${m(o.shippingTotal)}`,
    ...(o.taxTotal ? [`${o.taxLabel ?? "Tax"} ${m(o.taxTotal)}`] : []),
    `Total paid ${o.currency} ${m(o.total)}`,
    "",
    `Delivering to: ${o.address}`,
    o.shippingMethod ?? "",
  ].join("\n");
}

export function orderPaid(o: OrderForEmail, link: string): Email {
  return {
    subject: `It’s yours: order ${o.code}`,
    html: layout({
      preheader: `Order ${o.code} is confirmed. We'll write again when it ships.`,
      title: `It’s yours, ${o.firstName}.`,
      body:
        p(`Your payment went through and order <span style="font-family:${MONO};letter-spacing:.08em;white-space:nowrap">${o.code}</span> is confirmed. We’re packing it now and will write again the moment it ships.`) +
        receipt(o),
      cta: { href: link, label: "View your order" },
    }),
    text: `It's yours, ${o.firstName}.\n\nOrder ${o.code} is confirmed. We'll write again when it ships.\n\n${receiptText(o)}\n\nView your order: ${link}\n\nReply to this email and a person answers.`,
  };
}

export function adminNewOrder(o: OrderForEmail & { email: string; phone: string }): Email {
  const total = `${o.currency} ${formatMoney(o.total, o.currency)}`;
  return {
    subject: `New order ${o.code} · ${total}`,
    html: layout({
      preheader: `${o.lines.reduce((n, l) => n + l.quantity, 0)} pieces for ${o.firstName}`,
      title: `New order ${o.code}`,
      body: p(`Paid by ${esc(o.firstName)} &middot; ${esc(o.email)} &middot; ${esc(o.phone)}. Pack and ship from the admin.`) + receipt(o),
    }),
    text: `New order ${o.code}, ${total}\nCustomer: ${o.firstName} <${o.email}> ${o.phone}\n\n${receiptText(o)}`,
  };
}

export function orderLink(code: string, link: string): Email {
  return {
    subject: `Your link to order ${code}`,
    html: layout({
      preheader: "Open your order on this device.",
      title: "Here’s your order.",
      body: p(`Use the button below to open order <span style="font-family:${MONO};white-space:nowrap">${code}</span> on this device. The link replaces any earlier one we sent.`) + muted("Didn’t ask for this? You can ignore it; nothing changes."),
      cta: { href: link, label: "Open my order" },
    }),
    text: `Open order ${code} on this device: ${link}\n\nThe link replaces any earlier one. Didn't ask for this? Ignore it.`,
  };
}

export function adminPaymentProblem(code: string, problem: string): Email {
  return {
    subject: `Action needed on ${code}`,
    html: layout({ preheader: problem, title: `Action needed on ${code}`, body: p(esc(problem)) }),
    text: `Action needed on ${code}\n\n${problem}`,
  };
}

// ---------------------------------------------------------------------------
// Catalogue and contact
// ---------------------------------------------------------------------------

export function welcome(): Email {
  const url = absolute("/shop");
  return {
    subject: "You’re on the list",
    html: layout({
      preheader: "First word on every drop.",
      title: "You’re on the list.",
      body: p("You’ll hear from us when a drop is coming, before it lands. One email per drop, nothing in between.") + muted("Changed your mind? Reply and we’ll take you off."),
      cta: { href: url, label: "See what’s out now" },
    }),
    text: `You're on the list.\n\nOne email per drop, nothing in between. Reply to leave.\n\n${url}`,
  };
}

export function contactAck(): Email {
  return {
    subject: "We have your message",
    html: layout({
      preheader: "A person reads every message.",
      title: "Thank you for writing.",
      body: p("Your message reached client services. A person reads every one and will reply to this address.") + muted("If it’s about an order, reply here with anything you’d like to add."),
    }),
    text: `Thank you for writing.\n\nYour message reached client services. A person will reply to this address.`,
  };
}

export function contactAdmin(m: { name: string; email: string; subject: string | null; message: string }): Email {
  return {
    subject: `Message from ${m.name}${m.subject ? ` · ${m.subject}` : ""}`,
    html: layout({
      preheader: m.message.slice(0, 90),
      title: `Message from ${m.name}`,
      body:
        muted(`${esc(m.email)}${m.subject ? ` &middot; ${esc(m.subject)}` : ""}`) +
        `<p style="margin:0 0 20px;white-space:pre-wrap">${esc(m.message)}</p>` +
        muted("Reply to this email to answer them directly."),
    }),
    text: `From ${m.name} <${m.email}>${m.subject ? ` (${m.subject})` : ""}\n\n${m.message}`,
  };
}

// ---------------------------------------------------------------------------
// Shipping and admin
// ---------------------------------------------------------------------------

export type Shipment = { carrier: string; trackingNumber: string | null; trackingUrl: string | null };

export function orderShipped(o: { code: string; firstName: string; lines: OrderForEmail["lines"] }, s: Shipment, orderUrl: string): Email {
  const pieces = o.lines.map((l) => `${l.name} · ${l.size}${l.quantity > 1 ? ` × ${l.quantity}` : ""}`);
  const tracking = s.trackingNumber
    ? `${esc(s.carrier)} &middot; <span style="font-family:${MONO};letter-spacing:.04em">${esc(s.trackingNumber)}</span>`
    : esc(s.carrier);
  return {
    subject: `On its way: order ${o.code}`,
    html: layout({
      preheader: `Order ${o.code} has left us with ${s.carrier}.`,
      title: `It’s on its way, ${o.firstName}.`,
      body:
        p(`Order <span style="font-family:${MONO};letter-spacing:.08em;white-space:nowrap">${o.code}</span> has left us and is with the courier.`) +
        `<p style="margin:0 0 6px;font:500 11px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${STONE}">Courier</p>` +
        p(tracking) +
        `<p style="margin:0 0 6px;font:500 11px ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${STONE}">In the parcel</p>` +
        p(pieces.map(esc).join("<br>")) +
        muted(`You can also <a href="${esc(orderUrl)}" style="color:${INK}">view your order</a> any time.`),
      cta: s.trackingUrl ? { href: s.trackingUrl, label: "Track your parcel" } : { href: orderUrl, label: "View your order" },
    }),
    text: `It's on its way, ${o.firstName}.\n\nOrder ${o.code} has left us with ${s.carrier}${s.trackingNumber ? ` (tracking ${s.trackingNumber})` : ""}.\n\nIn the parcel:\n${pieces.join("\n")}\n\n${s.trackingUrl ? `Track it: ${s.trackingUrl}\n` : ""}Your order: ${orderUrl}`,
  };
}

export function adminSignIn(link: string): Email {
  return {
    subject: "Your Upscale sign-in link",
    html: layout({
      preheader: "Signs you in to the Upscale admin. Works once, for 15 minutes.",
      title: "Sign in to Upscale.",
      body:
        p("This link signs you in to the Upscale admin on the device you open it on. It works once and expires in 15 minutes.") +
        muted("Didn’t ask for it? Ignore this email; nobody can sign in without the link."),
      cta: { href: link, label: "Sign in" },
    }),
    text: `Sign in to the Upscale admin (works once, for 15 minutes):\n${link}\n\nDidn't ask for it? Ignore this email.`,
  };
}

export function customerSignIn(link: string): Email {
  return {
    subject: "Your Upscale sign-in link",
    html: layout({
      preheader: "Signs you in to your account. Works once, for 30 minutes.",
      title: "Your sign-in link.",
      body:
        p("Tap below to sign in. If you don’t have an account yet, this creates one, and any orders you placed with this email appear in it.") +
        muted("It works once and expires in 30 minutes. Didn’t ask for it? Ignore this email; nothing changes."),
      cta: { href: link, label: "Sign in" },
    }),
    text: `Sign in to your Upscale account (works once, for 30 minutes):\n${link}\n\nDidn't ask for it? Ignore this email.`,
  };
}
