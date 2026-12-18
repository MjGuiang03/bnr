-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "bookingId" TEXT;

-- AlterTable
ALTER TABLE "SystemConfig" ADD COLUMN     "bdoQrUrl" TEXT,
ADD COLUMN     "bpiQrUrl" TEXT,
ADD COLUMN     "gcashQrUrl" TEXT,
ADD COLUMN     "mayaQrUrl" TEXT,
ALTER COLUMN "cancellationPolicy" SET DEFAULT '';

-- CreateIndex
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");

-- CreateIndex
CREATE INDEX "Booking_batchId_idx" ON "Booking"("batchId");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");
