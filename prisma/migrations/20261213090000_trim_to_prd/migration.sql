-- DropForeignKey
ALTER TABLE "LookPiece" DROP CONSTRAINT "LookPiece_lookId_fkey";

-- DropForeignKey
ALTER TABLE "LookPiece" DROP CONSTRAINT "LookPiece_productId_fkey";

-- DropForeignKey
ALTER TABLE "StockAlert" DROP CONSTRAINT "StockAlert_variantId_fkey";

-- DropTable
DROP TABLE "ContactMessage";

-- DropTable
DROP TABLE "Look";

-- DropTable
DROP TABLE "LookPiece";

-- DropTable
DROP TABLE "StockAlert";

