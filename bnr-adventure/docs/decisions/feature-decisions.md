# Feature and business logic decisions

| ADR | Decision | Status |
|---|---|---|
| [ADR-009](records/ADR-009-server-computed-price-and-capacity.md) | Server calculates price, checks seats in a transaction | Accepted |
| [ADR-010](records/ADR-010-manual-payment-verification.md) | Manual payment with receipt upload | Accepted |
| [ADR-011](records/ADR-011-booking-status-lifecycle.md) | Bookings start pending/unpaid, confirmed on verification | Accepted |
| [ADR-012](records/ADR-012-paid-bookings-cancelled-through-support.md) | Paid bookings cancelled through support | Accepted |
| [ADR-017](records/ADR-017-booking-modal-and-merged-admin-pages.md) | Booking modal, merged bookings and payments page | Accepted |
| [ADR-018](records/ADR-018-shared-revenue-calculations.md) | One set of revenue rules | Accepted |
| [ADR-021](records/ADR-021-upload-size-limits.md) | 100 MB video, 10 MB image | Accepted |
| [ADR-025](records/ADR-025-admin-configurable-joiner-limit.md) | Admin sets the joiner limit in Settings | Superseded by ADR-028 |
| [ADR-028](records/ADR-028-joiner-limit-from-trip-seats.md) | Joiner limit = the trip's "Seats per departure" | Accepted |
| [ADR-034](records/ADR-034-hybrid-pagination-one-pager.md) | Server paging for the big lists, browser paging for the rest, one pager design | Accepted |

## Business rules with no record

These rules exist in the code. No record explains why.

| Rule | Source |
|---|---|
| `almost_full` at 80% of seats | `batchStatus` in `src/backend/data/prisma/` |
| Default deposit 50% | `SystemConfig.depositPercentage` default |
| Announcement `endDate` = 7 days | `createAnnouncement` |
| Booking form limit 10 joiners, server limit 30 | `BookingForm.tsx`, `src/app/api/bookings/route.ts` |
| Earliest free date = tomorrow | `BookingForm.tsx` |
| One waiver for each booking (not each joiner) | Unique `BookingWaiver.bookingId` |
| Cancellation policy is text only, not applied by code | `SystemConfig.cancellationPolicy` |
| Unpaid bookings hold no seats. The first to send a receipt gets them. | [ADR-029](records/ADR-029-seats-taken-at-payment.md) |
| Reviews are private feedback for admins; one review per finished booking | [ADR-030](records/ADR-030-private-review-feedback.md) |

## Features that are not implemented

Destination management, itineraries, maps, payment gateway, booking emails, reminders, coordinator pages. See [module index](../modules/README.md#modules-that-do-not-exist).
