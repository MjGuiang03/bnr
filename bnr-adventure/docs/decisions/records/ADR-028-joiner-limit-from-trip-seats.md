# ADR-028: Joiner limit comes from the trip's seats

- Date: 2026-12-18
- Status: Accepted
- Category: Feature
- Supersedes: [ADR-025](ADR-025-admin-configurable-joiner-limit.md)

## Context
ADR-025 added one joiner limit for the whole site in Admin → Settings. On the same day, the developer said that the limit must depend on what the admin sets when they post an adventure, and not on the settings page.

## Options Considered
1. One limit for the whole site in Admin → Settings (ADR-025).
2. The limit comes from each trip's "Seats per departure" field (`Adventure.maxParticipants`).

## Decision
Use option 2.

- The booking form allows up to `maxParticipants` joiners. For a chosen departure, it allows the lower of `maxParticipants` and the seats left.
- `POST /api/bookings` refuses more than `maxParticipants` names with HTTP 400 "Book up to N joiners at a time." For a departure, `createBooking` also checks the seats left.
- Browser-storage mode only: if the server does not know the trip, the limit is 100 (the highest value of the admin form's seat field). Browser-storage mode was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)).
- The Admin → Settings field and the column `SystemConfig.maxJoinersPerBooking` are removed. That column was never in a deployed migration.

## Rationale
The developer's words on 2026-12-18: "that should be dependent to admin post to adventure", and "not on settings". The trip form already has the seat field, and the public trip page shows it as "Max N joiners".

## Advantages
- Each trip has its own limit.
- No extra field for the admin. No extra database query on booking.

## Disadvantages and Trade-offs
- One booking can take all the seats of a trip.

## Consequences
- To change the limit for a trip, change "Seats per departure" in the trip form.

## Related Components
- `src/app/api/bookings/route.ts`, `src/frontend/components/bookings/BookingForm.tsx`, `src/frontend/components/admin/TripForm.tsx`

## References
- [Booking management](../../modules/booking-management.md)
