-- ADR-029: a booking takes seats only once it is paid for (receipt sent, payment verified, or
-- confirmed by staff). Until now every booking took its seats when it was made, paid or not.
-- Recount each departure so unpaid bookings stop holding seats. Same rule as holdsSeats()
-- in src/shared/lib/seats.ts.
UPDATE "DepartureBatch" AS d
SET "bookedSlots" = COALESCE((
      SELECT SUM(b."participantCount")
      FROM "Booking" AS b
      WHERE b."batchId" = d."id"
        AND b."status" <> 'cancelled'
        AND (
          b."status" IN ('confirmed', 'completed')
          OR b."paymentStatus" IN ('payment_submitted', 'verified')
        )
    ), 0),
    "updatedAt" = now();

-- Relabel open departures from the new counts. Same thresholds as batchStatus()
-- in src/backend/data/prisma/shared.ts.
UPDATE "DepartureBatch"
SET "status" = CASE
      WHEN "bookedSlots" >= "maxCapacity" THEN 'sold_out'
      WHEN "bookedSlots" >= "maxCapacity" * 0.8 THEN 'almost_full'
      ELSE 'open'
    END
WHERE "status" NOT IN ('cancelled', 'completed');
