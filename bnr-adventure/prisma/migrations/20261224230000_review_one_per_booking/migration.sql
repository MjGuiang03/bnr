-- One review per booking. Reviews are now private feedback that admins read (see ADR-030).
-- Older code saved each review twice in database mode (KI-25), so first keep only the earliest
-- review of each booking. Reviews with no booking are kept: Postgres allows many NULLs in a unique index.
DELETE FROM "Review" r
USING "Review" older
WHERE r."bookingId" IS NOT NULL
  AND older."bookingId" = r."bookingId"
  AND (older."createdAt" < r."createdAt" OR (older."createdAt" = r."createdAt" AND older."id" < r."id"));

CREATE UNIQUE INDEX "Review_bookingId_key" ON "Review"("bookingId");
