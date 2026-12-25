# ADR-030: Reviews are private feedback that only admins read

- Date: 2026-12-24
- Status: Accepted
- Category: Feature
- Closes: [KI-18](../../debugging/known-issues.md#ki-18)

## Context
Travelers could write a Summit Logbook entry (1–5 stars and a comment) on My Bookings, but no page showed reviews to anyone. `GET /api/reviews` and RPC `getAllReviews` returned every review, with the reviewer's name, to any visitor. The server did not check that the trip was over, did not limit reviews to one per booking, and did not require a booking at all.

## Options Considered
1. Show reviews publicly on each adventure page.
2. Keep reviews private and show them to admins as feedback.

## Decision
Use option 2 (chosen by the developer on 2026-12-24).

- Admins read all reviews on `/admin/feedback`: average rating, average per trip (lowest first), a filter for 1–2 star reviews, and the comments.
- RPC `getAllReviews` returns all reviews to admins and only their own reviews to travelers. It refuses signed-out callers. `GET /api/reviews` is admin only.
- `createReview` in `src/backend/data/prisma/reviews.ts` enforces the rules for both the RPC and the REST path: a review needs the reviewer's own booking, the trip must be over (`tripIsOver` in `src/shared/lib/reviewRules.ts`), and each booking gets one review. The trip name and date come from the booking.
- Migration `20261224230000_review_one_per_booking` deletes duplicate reviews of a booking (keeps the earliest) and adds a unique index on `Review.bookingId`.
- The review form and the thank-you messages tell travelers that only the BNR team reads their entry.

## Rationale
Private feedback is more honest, and fake reviews cannot mislead customers. The data stays, so public reviews remain possible later.

## Consequences
- Showing reviews publicly later needs a new ADR, and the travelers' consent, because they were told their entries are private.
- Browser-storage mode does not enforce the review rules. Browser-storage mode was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)).
