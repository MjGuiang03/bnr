-- ADR-024: soft delete for adventures. deleteAdventure sets this column; the row is kept.
ALTER TABLE "Adventure" ADD COLUMN "deletedAt" TIMESTAMP(3);
