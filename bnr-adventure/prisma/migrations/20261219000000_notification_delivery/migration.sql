-- Notification delivery: per-user rows for announcements, saved notification settings,
-- and a dedupe key so retries and daily reminder runs never notify twice.

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "bookingUpdates" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailNotifications" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "announcementId" TEXT,
ADD COLUMN     "dedupeKey" TEXT;

-- Data: old broadcast rows (userId = 'all') had one read flag for everyone (KI-02).
-- Copy each one to every user, then remove the shared row.
INSERT INTO "Notification" ("id", "userId", "title", "message", "type", "read", "linkUrl", "createdAt")
SELECT n."id" || '-' || u."id", u."id", n."title", n."message", n."type", false, n."linkUrl", n."createdAt"
FROM "Notification" n
CROSS JOIN "User" u
WHERE n."userId" = 'all';

DELETE FROM "Notification" WHERE "userId" = 'all';

-- Data: support alerts for admins used the "coordinator" type and showed as "Guide note".
UPDATE "Notification" SET "type" = 'support' WHERE "type" = 'coordinator' AND "title" = 'New support inquiry';

-- CreateIndex
CREATE INDEX "Notification_announcementId_idx" ON "Notification"("announcementId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
