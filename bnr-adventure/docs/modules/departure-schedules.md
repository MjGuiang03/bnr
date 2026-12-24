# Departure schedules module

## 1. Overview

A departure batch is one scheduled date of an adventure. It has a departure date, a return date, a seat limit, a price, and a status. Travelers book a seat on a batch.

This module is the nearest thing to an itinerary in the application. It does not have day plans or activities.

## 2. Responsibilities

- Let admins add, change the status of, and delete departures.
- Count the seats that bookings take.
- Show open departures with seats left in the booking form.

## 3. Source files

| File | Content |
|---|---|
| `src/app/admin/adventures/page.tsx` | Create batches; auto-create when an adventure is made. A date that fails to save stays in the form; the saved ones go into the list at once. |
| `src/app/admin/adventures/[id]/page.tsx` | Status change and delete of batches, in the joiner dialog of each date |
| `src/frontend/components/bookings/BookingForm.tsx` | Shows batches from today (Philippine date) that are not `cancelled` or `completed` |
| `src/backend/data/publicPages.ts` | `getBookableDepartures`: the same list, read on the server for the trip page |
| `src/app/(member)/(shell)/home/page.tsx` | Reads all batches for the home page |
| `src/app/admin/coordinators/page.tsx` | Joiner list for each batch (`getDepartureManifest`) |
| `src/backend/data/prisma/` | `getAllDepartureBatches`, `getDepartureBatchById`, `getDepartureBatchesByAdventure`, `createDepartureBatch`, `updateDepartureBatch`, `deleteDepartureBatch`, `batchStatus` |

## 4. Important functions

| Function | Behavior |
|---|---|
| `createDepartureBatch(data)` | Saves the batch with `bookedSlots = 0`. |
| `updateDepartureBatch(id, updates)` | Saves allowed fields. Ignores `bookedSlots`. Does not recalculate `status`. |
| `deleteDepartureBatch(id)` | Deletes the batch. Bookings keep their data with `batchId = NULL`. |
| `batchStatus(booked, max, current)` | See [database operations](../database/database-operations.md#batch-status-calculation). |

## 5. Database dependencies

Table `DepartureBatch`. Parent: `Adventure`. Children: `Booking` (through `batchId`).

## 6. API endpoints

| RPC function | Access | Audit log |
|---|---|---|
| `getAllDepartureBatches` | Public | |
| `getDepartureBatchById` | Public | |
| `getDepartureBatchesByAdventure` | Public | |
| `createDepartureBatch` | Admin | `Scheduled departure` |
| `updateDepartureBatch` | Admin | none |
| `deleteDepartureBatch` | Admin | `Deleted departure` |

## 7. Inputs and outputs

Input fields: see `BATCH_FIELDS` in [database operations](../database/database-operations.md#input-filter). Output: the `DepartureBatch` type.

## 8. Validation rules

- The server does not validate dates, capacity, or price.
- `bookedSlots` cannot be set through the API.

## 9. Business logic

### Status values

| Status | Meaning | Set by |
|---|---|---|
| `open` | Seats are available | Default. `batchStatus`. |
| `almost_full` | 80% or more of seats are taken | `batchStatus` |
| `sold_out` | All seats are taken | `batchStatus` |
| `completed` | The trip is done. No new bookings. | Admin |
| `cancelled` | The trip will not run. No new bookings. | Admin |

```mermaid
stateDiagram-v2
  [*] --> open
  open --> almost_full: bookings reach 80%
  almost_full --> sold_out: bookings reach 100%
  sold_out --> almost_full: cancellation
  almost_full --> open: cancellation
  open --> completed: admin
  almost_full --> completed: admin
  sold_out --> completed: admin
  open --> cancelled: admin
  almost_full --> cancelled: admin
  sold_out --> cancelled: admin
```

### Seat rules

- A booking takes one seat for each joiner, but only when it is paid for: the receipt is sent, the payment is verified, or staff confirm it ([ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md)). `bookedSlots` counts these bookings only.
- A booking is refused if `bookedSlots + joiners > maxCapacity`. Making the booking does not take seats.
- A receipt is refused if the departure no longer has room for the booking. The first travelers to send a receipt get the seats.
- A booking is refused if the batch status is `completed` or `cancelled`.
- A cancellation, or a rejected receipt, gives back the seats.
- The booking price uses `batch.price`. If `batch.price` is 0, it uses `adventure.price`.

### Booking form rules (browser)

- Shows batches with `departureDate >= today` and status not `cancelled` or `completed`.
- A batch with no seats left, or status `sold_out`, cannot be selected.
- If the adventure has no batches, the form shows a date field. The minimum date is tomorrow.

## 10. Error handling

Messages from `createBooking`: `That departure no longer exists.`, `That departure is closed.`, `Only N slots left on this departure.`, `This departure is sold out.`

Messages when a receipt is sent and the seats are gone (HTTP 409): `This departure filled up: other joiners paid for the last seats first. If you already sent the money, contact support.`, `Only N seats left on this departure, but this booking is for M. …`, `That departure is closed. …`

## 11. Dependencies

- [Adventure management](adventure-management.md)
- [Booking management](booking-management.md)

## 12. Known limitations

- If an admin lowers `maxCapacity`, the status does not change. [KI-16](../debugging/known-issues.md#ki-16)
- If an admin cancels a batch, its bookings do not change. The travelers get no notification. **Not yet implemented.**
- `completed` is not set automatically after the return date.
- `coordinatorId` has no foreign key. `coordinatorName` is a copy.
- A booking without a batch (free date) takes no seats. Capacity is not checked for it.
- Possible overbooking under parallel requests. [KI-15](../debugging/known-issues.md#ki-15)
