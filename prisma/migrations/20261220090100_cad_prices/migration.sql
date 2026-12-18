-- Give every product and shipping rate a CAD amount, so nothing sells for
-- CA$0. Starting points only, from the USD amount at 1.4, rounded (products to
-- the nearest CA$5, rates to the dollar); set the real ones in the admin.
INSERT INTO "ProductPrice" ("productId", "currency", "amount")
SELECT "productId", 'CAD', (ROUND("amount" * 1.4 / 500) * 500)::int
FROM "ProductPrice"
WHERE "currency" = 'USD'
ON CONFLICT ("productId", "currency") DO NOTHING;

INSERT INTO "ShippingRate" ("id", "zoneId", "name", "currency", "amount", "minDays", "maxDays", "active")
SELECT 'cad_' || "id", "zoneId", "name", 'CAD', (ROUND("amount" * 1.4 / 100) * 100)::int, "minDays", "maxDays", "active"
FROM "ShippingRate"
WHERE "currency" = 'USD'
ON CONFLICT ("zoneId", "name", "currency") DO NOTHING;
