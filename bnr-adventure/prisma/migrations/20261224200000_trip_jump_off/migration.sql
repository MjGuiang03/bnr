-- Jump-off (trailhead) details per trip, shown to joiners in their booking. Additive: existing rows get an empty object.
ALTER TABLE "Adventure" ADD COLUMN "jumpOff" JSONB NOT NULL DEFAULT '{}';
