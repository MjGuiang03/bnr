-- Indexes for the paged admin lists, inboxes and per-trip reads (performance pass, branch perf).
-- Plain CREATE INDEX: the tables are small before launch, so the short lock is fine.
-- DropIndex
DROP INDEX "Notification_userId_idx";

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE INDEX "DepartureBatch_adventureId_departureDate_idx" ON "DepartureBatch"("adventureId", "departureDate");

-- CreateIndex
CREATE INDEX "Booking_createdAt_idx" ON "Booking"("createdAt");

-- CreateIndex
CREATE INDEX "Booking_adventureId_idx" ON "Booking"("adventureId");

-- CreateIndex
CREATE INDEX "Booking_status_paymentStatus_idx" ON "Booking"("status", "paymentStatus");

-- CreateIndex
CREATE INDEX "PaymentReceipt_bookingId_idx" ON "PaymentReceipt"("bookingId");

-- CreateIndex
CREATE INDEX "PaymentReceipt_status_submittedAt_idx" ON "PaymentReceipt"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_read_idx" ON "Notification"("userId", "read");

-- CreateIndex
CREATE INDEX "Review_adventureId_idx" ON "Review"("adventureId");

-- CreateIndex
CREATE INDEX "Review_userId_idx" ON "Review"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_category_timestamp_idx" ON "AuditLog"("category", "timestamp");

-- CreateIndex
CREATE INDEX "SupportTicket_userId_createdAt_idx" ON "SupportTicket"("userId", "createdAt");

