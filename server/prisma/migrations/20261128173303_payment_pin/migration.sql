-- AlterTable
ALTER TABLE "users" ADD COLUMN     "daily_limit" DECIMAL(14,2),
ADD COLUMN     "pin_failed_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pin_hash" TEXT,
ADD COLUMN     "pin_locked_until" TIMESTAMP(3);
