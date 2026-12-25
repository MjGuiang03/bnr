# ADR-024: Soft delete for adventures

- Date: 2026-12-18
- Status: Accepted
- Category: Database
- Supersedes: ADR-020, for adventures only. ADR-020 still applies to the other relations.

## Context
Before this change, an admin delete removed the `Adventure` row. The cascade rules of ADR-020 then removed its departures, videos and reviews. Migration `20261218000000_idempotency_ratelimit_restrict` changed `Booking.adventureId` and `Booking.batchId` to `ON DELETE RESTRICT`. After that migration, `deleteAdventure` refused a trip that had bookings, and the admin had to set the trip inactive. See [KI-05](../../debugging/known-issues.md#ki-05).

## Options Considered
1. Keep the hard delete with the restrict rule. The admin cannot delete a trip that has bookings.
2. Soft delete: keep the row and mark it deleted.

## Decision
Use soft delete (option 2).

- `Adventure.deletedAt` (nullable timestamp) marks a deleted trip.
- `deleteAdventure` sets `deletedAt` to the current time, `active` to false, and `featured` to false. It does not remove the row.
- `getAllAdventures` leaves out deleted trips for all users, also for admins.
- `getAllDepartureBatches` and `getAllVideos` leave out the departures and videos of deleted trips.
- `getAdventureById` still returns a deleted trip. Old bookings can then show their trip details. The RPC handler returns null to non-staff users, because the trip is inactive.
- `updateAdventure` does not change a deleted trip. It returns null.
- New bookings are refused, because the trip is inactive.

## Rationale
The developer chose "soft delete" on 2026-12-18. The [decisions list](../README.md#decisions-that-need-developer-confirmation) asked: "Is cascade delete of bookings wanted? Or must adventures be soft-deleted?" Soft delete keeps booking, payment and review records. Further reasoning not documented.

## Advantages
- Bookings, payment receipts, reviews and videos keep their trip.
- An admin can delete any trip, also a trip with bookings.
- A developer can restore a trip in the database: set `deletedAt` to null.

## Disadvantages and Trade-offs
- The admin pages have no restore button. Restore needs a database change.
- Every new list query for trips, departures or videos must filter on `deletedAt`.
- Browser-storage mode still removes the trip from browser storage (hard delete). That mode is for demos only. Browser-storage mode was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)).

## Consequences
- Run migration `20261218120000_soft_delete_adventures` before you deploy this code.
- Deleted rows stay in the database. Plan data clean-up separately if needed.

## Related Components
- `prisma/schema.prisma` (`Adventure.deletedAt`)
- `src/backend/data/prisma/adventures.ts`, `src/backend/data/prisma/departures.ts`, `src/backend/data/prisma/videos.ts`
- `src/app/api/rpc/route.ts` (`deleteAdventure`, `getAdventureById`)
- `src/app/admin/adventures/page.tsx`, `src/app/admin/adventures/[id]/page.tsx`

## References
- [ADR-020](ADR-020-cascade-delete-relations.md)
- [Adventure management](../../modules/adventure-management.md)
