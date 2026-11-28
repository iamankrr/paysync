-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'SECURITY_ALERT';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notify_money" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notify_requests" BOOLEAN NOT NULL DEFAULT true;
