# Booking management module

## 1. Overview

A booking is a reservation by one user for one adventure, for one or more joiners. A booking starts as `pending` and `unpaid`. It becomes `confirmed` when an admin verifies the payment.

## 2. Responsibilities

- Make a booking with joiner names and a departure.
- Calculate the price and check the seats on the server.
- Show the user's bookings, the voucher, and the status.
- Let staff change the status. Let the owner cancel an unpaid booking.

## 3. Source files

| File | Content |
|---|---|
| `src/frontend/components/bookings/BookingForm.tsx` | Step 1 form: departure, joiner count, names. Calls `POST /api/bookings`. Loads when the booking modal first opens. Shows the departures the page read on the server, then asks for them again. |
| `src/app/(public)/adventures/[id]/TripBooking.tsx` | Opens the booking modal. `?book=1` opens it on load. |
| (no file) `/book/:id` | Old URL. `next.config.js` redirects it to `/adventures/:id?book=1`. |
| `src/app/(member)/bookings/[id]/page.tsx` | Voucher and status. One read: `getBookingView`. |
| `src/app/(member)/(shell)/my-bookings/page.tsx` | Upcoming bookings, trip history, review form, 25 a page per tab. One read: `getMyBookingsView`. |
| `src/frontend/data/bookingCache.ts` | After a payment or a waiver, updates the cached booking on `/my-bookings`, the voucher and the prep page |
| `src/app/admin/bookings/page.tsx` | Admin booking list and payment review. One page at a time from the server (`listBookings`); the dialog loads `getBookingDetail`. |
| `src/app/admin/page.tsx` | Dashboard with status change |
| `src/app/api/bookings/route.ts` | `GET`, `POST` |
| `src/app/api/bookings/[id]/route.ts` | `GET`, `PUT` |
| `src/backend/data/prisma/` | `createBooking`, `getBookingById`, `getAllBookings`, `getBookingsByUser`, `updateBookingStatus` |

## 4. Important functions

| Function | Behavior |
|---|---|
| `createBooking(...)` | Transaction. See [database operations](../database/database-operations.md#transaction-createbooking). |
| `updateBookingStatus(id, status)` | Transaction with the booking row locked. Gives back the seats when the booking stops holding them (cancel). Takes them when it starts (reactivated or confirmed while paid for, or confirmed by staff); fails if too few are left. [ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md) |
| `requireOwnBooking(req, id)` | Returns the booking if the user owns it or is staff. |

## 5. Database dependencies

`Booking`, `Adventure`, `DepartureBatch`. Related: `PaymentReceipt`, `BookingWaiver`.

## 6. API endpoints

| Method | Path or RPC | Access |
|---|---|---|
| POST | `/api/bookings` | User |
| GET | `/api/bookings` (no `userId`) | Staff |
| GET | `/api/bookings?userId=<id>` | Self or staff |
| GET | `/api/bookings/:id` | Owner or staff |
| PUT | `/api/bookings/:id` | Owner (cancel only) or staff |
| RPC | `getBookingById`, `getBookingsByUser`, `getBookingView`, `getBookingPrep` | Owner or staff |
| RPC | `getMyBookingsView` | User (own bookings only) |
| RPC | `listBookings`, `getBookingDetail` | Admin |
| RPC | `updateBookingStatus` | Owner (cancel only) or staff. Staff changes are audited. |

Details: [API reference](../api/api-reference.md#bookings).

## 7. Inputs and outputs

`POST /api/bookings` body:

```json
{
  "adventureId": "mt-pulag",
  "participantNames": ["Juan Dela Cruz", "Maria Santos"],
  "date": "2027-01-15",
  "batchId": "batch-1"
}
```

The browser also sends `userId`, `adventureTitle`, `participantCount`, and `price`. The server ignores them. It uses the session user and calculates the price.

Response `201`: the `Booking` object.

## 8. Validation rules

| Rule | Where | Error |
|---|---|---|
| `adventureId` is required | Server | 400 `Choose a departure and add at least one joiner.` |
| `participantNames` is a non-empty array | Server | Same |
| `date` or `batchId` is required | Server | Same |
| Trip's `maxParticipants` ("Seats per departure") or fewer | Server | 400 `Book up to N joiners at a time.` |
| Trip's `maxParticipants` or fewer, and not more than seats left | Browser (`BookingForm`) | Input limit |
| User is logged in | Browser and server | `Log in first...` / 401 |
| Adventure exists and is active | Server | 404 or 409 |
| Batch rules | Server | See [departure schedules](departure-schedules.md#seat-rules) |

Empty joiner names: the browser uses the user's name for joiner 1 and `Joiner N` for others. The server trims names and removes empty names. If no name stays, it saves `Lead joiner`.

## 9. Business logic

### Price

`price = unitPrice × joinerCount`. `unitPrice` is `batch.price`, or `adventure.price` if no batch is used or the batch price is 0. `Booking.price` is the **total**. See [ADR-009](../decisions/records/ADR-009-server-computed-price-and-capacity.md).

### Status

See [business logic](../workflows/business-logic.md#booking-status) for the full state diagram.

| `status` | Meaning |
|---|---|
| `pending` | Made. Not paid or payment not verified. |
| `confirmed` | Payment verified, or staff confirmed it. |
| `completed` | Trip is done. Set by staff. |
| `cancelled` | Cancelled. Seats it held are given back. |

### Display status (voucher page)

`src/app/(member)/bookings/[id]/page.tsx` shows one label:

The page tests the conditions in this order. The first true condition gives the label.

| Order | Condition | Label |
|---|---|---|
| 1 | `status = cancelled` | Cancelled |
| 2 | `status = confirmed` or `paymentStatus = verified` | Confirmed |
| 3 | `paymentStatus = payment_submitted` | Payment under review |
| 4 | other | Awaiting deposit |

A code comment says that `my-bookings` uses the same rules.

### Trip history (My bookings)

A booking is "completed" in `my-bookings` if `status = completed`, or if `status = confirmed` and `date` is before today. This is a browser calculation. It does not change the database.

### Cancellation

- Staff can set any status.
- The owner can only set `cancelled`.
- The owner cannot cancel when `paymentStatus = verified`. Message: `Paid bookings are cancelled through support so we can arrange a refund or transfer.` See [ADR-012](../decisions/records/ADR-012-paid-bookings-cancelled-through-support.md).
- The traveler UI has no cancel button. Verified by search: only admin pages call `updateBookingStatus`.

## 10. Error handling

- Errors with a message from `createBooking` return 409 with the message.
- Prisma errors return 500 with `We couldn’t create your booking. Try again.`
- The browser shows the message in the form.

## 11. Dependencies

- [Authentication](authentication.md)
- [Adventure management](adventure-management.md)
- [Departure schedules](departure-schedules.md)
- [Payment management](payment-management.md)

## 12. Known limitations

- No booking delete function.
- No notification to the traveler when the booking is made. Only payment events make notifications.
- `completed` is not set automatically.
