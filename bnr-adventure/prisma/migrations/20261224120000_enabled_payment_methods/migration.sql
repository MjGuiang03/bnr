-- AlterTable
ALTER TABLE "SystemConfig" ADD COLUMN     "enabledPaymentMethods" TEXT[] DEFAULT ARRAY['gcash']::TEXT[];
