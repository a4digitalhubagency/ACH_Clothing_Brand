-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "clientIpHash" TEXT;

-- CreateIndex
CREATE INDEX "Order_clientIpHash_status_idx" ON "Order"("clientIpHash", "status");

