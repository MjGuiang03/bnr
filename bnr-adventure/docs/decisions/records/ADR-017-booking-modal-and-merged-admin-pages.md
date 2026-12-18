# ADR-017: Booking in a modal, and payments merged into the admin bookings page

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature

## Context
Booking had its own page (`/book/:id`). Admin payments had their own page (`/admin/payments`).

## Options Considered
Not documented.

## Decision
- Booking happens in a modal on `/adventures/:id`. `/book/:id` redirects to `/adventures/:id?book=1`.
- Payment review is a tab on `/admin/bookings`. `/admin/payments` redirects to `/admin/bookings?tab=review`.

## Rationale
Partly documented. Comments in the redirect pages: "Booking now happens in a modal on the adventure page. Old /book links land there with it open." and "Payments now live on the merged 'Bookings & payments' page." The design reason is not documented. `PRODUCT.md` principle 2 ("Booking must be effortless on a phone") is related but does not state this decision.

## Advantages
- Old links still work.

## Disadvantages and Trade-offs
- `BookingModal.tsx` was deleted (git status). Old references must be removed.

## Consequences
- Notification links use `/admin/bookings?tab=review`.

## Related Components
- `src/app/(public)/book/[id]/page.tsx`, `src/app/admin/payments/page.tsx`, `src/frontend/components/bookings/BookingForm.tsx`

## References
- `git status` on 2026-12-18
