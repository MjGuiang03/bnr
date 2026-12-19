-- Drivers and pickup points per trip. Additive: existing rows get empty lists.
ALTER TABLE "Adventure" ADD COLUMN "drivers" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "Adventure" ADD COLUMN "pickupPoints" JSONB NOT NULL DEFAULT '[]';
