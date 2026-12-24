# Business logic

This document collects the business rules that the code applies. Each rule gives its source.

## Roles and access

| Rule | Source |
|---|---|
| Registration always makes a `USER`. | `src/app/api/auth/register/route.ts` |
| Only an `ADMIN` can make staff accounts or change roles. | `src/app/api/admin/users/route.ts`, RPC `updateUserRole` |
| An admin cannot change their own role. | Same |
| Only `ADMIN` can open `/admin/*` pages. `COORDINATOR` goes to `/home`. | `src/proxy.ts` |
| Staff (`ADMIN`, `COORDINATOR`) can read all bookings, waivers, and users through the API. | RPC handlers |
| Travelers see only their own bookings, receipts, waivers, notifications, and tickets. | `requireOwnBooking`, `ownBooking`, `selfOrStaff` |
| Inactive adventures are hidden from users who are not staff. | RPC `getAllAdventures`, `getAdventureById` |
| Inactive videos are hidden from users who are not staff. | RPC `getAllVideos` |

## Price

| Rule | Source |
|---|---|
| The server calculates the price. It ignores the browser's price. | `createBooking` in `src/backend/data/prisma/` |
| Unit price = `batch.price`. If no batch, or `batch.price` is 0: `adventure.price`. | Same |
| `Booking.price` = unit price × joiner count. It is the total. | Same |
| Deposit = round(total × `depositPercentage` / 100). Default 50%. | `src/app/(member)/bookings/[id]/payment/page.tsx` |
| The traveler selects deposit or full payment. | Same |
| The server does not compare the paid amount with the price. | `POST /api/bookings/:id/payment` |
| Currency is Philippine peso (₱). Amounts are integers. | `src/shared/lib/revenue.ts` (`peso`), schema `Int` columns |

## Capacity

| Rule | Source |
|---|---|
| One joiner takes one seat. | `holdsSeats` (`src/shared/lib/seats.ts`) |
| A booking takes its seats only when it is paid for: receipt sent, payment verified, or staff confirmed it. Unpaid, rejected and cancelled bookings hold none. [ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md) | `changeBooking` |
| A booking with a batch is refused if seats left < joiners. It does not take seats. | `createBooking` |
| A receipt is refused (409) if the departure no longer has room for the booking. | `createPaymentReceipt` |
| A booking is refused for a batch with status `completed` or `cancelled`. | `createBooking` |
| A booking without a batch does not take or check seats. | Same |
| Cancellation and receipt rejection give back the seats the booking held. | `changeBooking` |
| `bookedSlots` cannot be set through the API. | `createDepartureBatch`, `updateDepartureBatch` |
| Status `almost_full` at 80% or more. `sold_out` at 100%. | `batchStatus` |
| Joiner limit for each booking: the trip's "Seats per departure" (`Adventure.maxParticipants`). The browser also limits to the seats left. [ADR-028](../decisions/records/ADR-028-joiner-limit-from-trip-seats.md) | `src/app/api/bookings/route.ts`, `src/frontend/components/bookings/BookingForm.tsx` |
| New adventure dates make batches with seats = `maxParticipants`. If a date fails to save, the trip is kept and the page names the dates to add again. | `src/app/admin/adventures/page.tsx` |

## Scheduling

| Rule | Source |
|---|---|
| The booking form shows batches with departure date today or later (Philippine date), and status not `cancelled` or `completed`. | `BookingForm.tsx`, `getBookableDepartures` |
| Without batches, the form asks for a date. The earliest date is tomorrow (Philippine date). | `BookingForm.tsx` |
| The booking `date` is the batch departure date when a batch is used. | `createBooking` |
| No check for overlap between bookings or trips of the same user. | Not found in code |

## Booking status

```mermaid
stateDiagram-v2
  [*] --> pending: POST /api/bookings
  pending --> confirmed: admin verifies payment<br/>or staff sets confirmed
  pending --> cancelled: owner (not verified) or staff
  confirmed --> completed: staff
  confirmed --> cancelled: staff only (owner refused if verified)
  pending --> completed: staff (possible, no check)
  cancelled --> pending: staff (possible, no check)
```

| Rule | Source |
|---|---|
| A new booking is `pending` and `unpaid`. | `createBooking` |
| Payment verification sets `confirmed` and `verified`. | `updatePaymentReceiptStatus` |
| Payment rejection sets `paymentStatus = rejected`. `status` stays. | Same |
| Staff can set any of the 4 statuses. The code has no transition check. | `PUT /api/bookings/:id`, RPC |
| The owner can set only `cancelled`. | Same |
| The owner cannot cancel when `paymentStatus = verified`. Reason in code: refund or transfer goes through support. | Same |
| A change from `cancelled` to another status takes the seats again if the booking is paid for or staff confirm it. It fails if too few seats are left. | `updateBookingStatus` |

## Payment

| Rule | Source |
|---|---|
| Methods: `gcash`, `maya`, `bdo`, `bpi`, `bank_transfer`. | REST payment route |
| Reference number and receipt image are required. | REST route and page |
| A receipt cannot be added to a booking with `paymentStatus = verified`. | REST route |
| A traveler can add a new receipt after a rejection. | No block in code |
| Rejection without a reason uses `Payment details could not be verified.` | `updatePaymentReceiptStatus` |
| Each admin gets a notification for each new receipt. | `createPaymentReceipt` |

## Cancellation policy

- The policy is text in `SystemConfig.cancellationPolicy`. The code does not apply it.
- Default text (from `src/backend/data/prisma/` and `prisma/seed.mjs`): downpayments are refundable or rebookable for PAGASA typhoon signals, DENR trail closures, or natural calamities. Voluntary cancellations within 72 hours of jump-off are transferable to another joiner.
- Refunds are not handled in the application. **Not yet implemented.**

## Notifications

| Rule | Source |
|---|---|
| An announcement is copied to the inbox of each targeted user. | `createAnnouncement` |
| A new support ticket notifies each admin. | `createSupportTicket` |
| Payment events notify admins or the traveler. | Payment functions |
| A user sees only their own notifications, 25 a page, newest first. | `listNotifications` |

## Reviews

| Rule | Source |
|---|---|
| Rating is limited to 1–5. A value that is not a number becomes 5. | `createReview` |
| A comment is required (REST). | `POST /api/reviews` |
| If a booking ID is given, it must belong to the user (REST). | Same |

## Validation rules

| Field | Rule | Where |
|---|---|---|
| Email | `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, unique, saved in lower case | Register |
| Password | 8+ characters | Register, admin create, change, reset |
| Joiner names | Array of 1–30. Empty names removed on the server. | `POST /api/bookings` |
| Upload type | `video/mp4`, `video/webm`, `video/quicktime`, `image/jpeg`, `image/png`, `image/webp` | Presign |
| Upload size | Video 100 MB, image 10 MB | Presign, `uploadLimits.ts` |
| Receipt image before resize | 15 MB, image only | Payment page |
| Waiver | 4 required fields | Waiver route |
| Adventure, batch, video, settings, announcement fields | No server validation. Field names are filtered. | Data layer |

## Revenue

See [administration](../modules/admin-management.md#7-revenue-rules-srcsharedlibrevenuets). A booking counts as paid revenue when `status` is `confirmed` or `completed`.
