-- The order code is short enough to guess, so the order page also needs the
-- secret the buyer's browser holds. No orders exist before this migration.
ALTER TABLE "Order" ADD COLUMN "accessTokenHash" TEXT NOT NULL;
