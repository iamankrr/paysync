-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "refund_of_id" TEXT;

-- CreateIndex
CREATE INDEX "transactions_refund_of_id_idx" ON "transactions"("refund_of_id");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_refund_of_id_fkey" FOREIGN KEY ("refund_of_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
