-- GST/HST charged on Canadian deliveries.
ALTER TABLE "Order" ADD COLUMN "taxTotal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "taxLabel" TEXT;

-- The total now includes GST/HST.
ALTER TABLE "Order" DROP CONSTRAINT "Order_amounts";
ALTER TABLE "Order" ADD CONSTRAINT "Order_amounts" CHECK (
  "subtotal" >= 0 AND "discount" >= 0 AND "shippingTotal" >= 0 AND "taxTotal" >= 0
  AND "total" = "subtotal" - "discount" + "shippingTotal" + "taxTotal"
);
