import "server-only";

import type { OrderForEmail } from "@/features/email/templates";
import type { Order, OrderLine } from "@/generated/prisma/client";

const regions = new Intl.DisplayNames(["en"], { type: "region" });

export function orderForEmail(o: Order & { lines: OrderLine[] }): OrderForEmail & { email: string; phone: string } {
  return {
    code: o.code,
    email: o.email,
    phone: o.phone,
    firstName: o.shipFirstName,
    currency: o.currency,
    lines: o.lines.map((l) => ({ name: l.name, size: l.size, colour: l.colour, quantity: l.quantity, lineTotal: l.lineTotal, imageUrl: l.imageUrl })),
    subtotal: o.subtotal,
    discount: o.discount,
    shippingTotal: o.shippingTotal,
    taxTotal: o.taxTotal,
    taxLabel: o.taxLabel,
    total: o.total,
    address: [
      `${o.shipFirstName} ${o.shipLastName}`,
      o.shipLine1,
      o.shipLine2,
      o.shipCity,
      o.shipRegion,
      o.shipPostalCode,
      regions.of(o.shipCountryCode) ?? o.shipCountryCode,
    ]
      .filter(Boolean)
      .join(", "),
    shippingMethod: o.shippingMethod,
  };
}
