-- Gallery photos for adventures (cover stays in imageUrl).
ALTER TABLE "Adventure" ADD COLUMN "images" TEXT[] DEFAULT ARRAY[]::TEXT[];
