-- AlterEnum
ALTER TYPE "EmailStatus" ADD VALUE 'ACCEPTED';

-- AlterTable
ALTER TABLE "email_logs" ADD COLUMN     "provider" TEXT,
ADD COLUMN     "providerMessageId" TEXT;
