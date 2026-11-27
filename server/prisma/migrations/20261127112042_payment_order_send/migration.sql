/*
  Warnings:

  - A unique constraint covering the columns `[sendTransactionId]` on the table `payment_orders` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PaymentOrderPurpose" AS ENUM ('TOPUP', 'SEND');

-- AlterTable
ALTER TABLE "payment_orders" ADD COLUMN     "purpose" "PaymentOrderPurpose" NOT NULL DEFAULT 'TOPUP',
ADD COLUMN     "recipientId" TEXT,
ADD COLUMN     "sendNote" TEXT,
ADD COLUMN     "sendTransactionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "payment_orders_sendTransactionId_key" ON "payment_orders"("sendTransactionId");
