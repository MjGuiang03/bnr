# Trip preparation module: waivers and check-in

## 1. Overview

This module helps travelers prepare for a trip and helps admins manage joiners on the trip day. It has three parts:

- A packing checklist and assembly information for the traveler.
- A waiver with emergency contact and medical information.
- A joiner list (manifest) with check-in for admins.

## 2. Responsibilities

- Show a packing checklist with progress.
- Show assembly and jump-off information.
- Save one waiver for each booking.
- Show all joiners of a departure, with waiver and check-in state.
- Let staff mark a booking as checked in.

## 3. Source files

| File | Content |
|---|---|
| `src/app/(member)/bookings/[id]/prep/page.tsx` | Tabs: `checklist`, `assembly`, `waiver`. Calls `POST /api/bookings/:id/waiver`. |
| `src/app/admin/coordinators/page.tsx` | "Joiner list" page: manifest by batch, waivers, check-in |
| `src/app/api/bookings/[id]/waiver/route.ts` | `GET`, `POST` |
| `src/backend/data/prisma/` | `submitWaiver`, `getWaiverByBookingId`, `getAllWaivers`, `toggleBookingCheckIn` |

## 4. Important functions

| Function | Behavior |
|---|---|
| `submitWaiver(data)` | Upserts the waiver on `bookingId`. Sets `signedAt` again on update. Sets `Booking.waiverSigned = true`. |
| `toggleBookingCheckIn(id, checkedIn)` | Sets `Booking.checkedIn`. |

## 5. Database dependencies

`BookingWaiver`, `Booking.waiverSigned`, `Booking.checkedIn`.

## 6. API endpoints

| Method | Path or RPC | Access |
|---|---|---|
| GET | `/api/bookings/:id/waiver` | Owner or staff |
| POST | `/api/bookings/:id/waiver` | Owner or staff |
| RPC | `getWaiverByBookingId`, `submitWaiver` | Owner or staff |
| RPC | `getAllWaivers` | Staff |
| RPC | `toggleBookingCheckIn` | Staff. Audit log `Checked in joiner` or `Undid check-in`. |

## 7. Inputs and outputs

`POST /api/bookings/:id/waiver` body:

```json
{
  "participantName": "Juan Dela Cruz",
  "emergencyContactName": "Ana Dela Cruz",
  "emergencyContactPhone": "+63 900 000 0000",
  "relationship": "Sister",
  "medicalConditions": "",
  "allergies": ""
}
```

Response `201`: `{ "message": "Waiver saved", "waiver": { ... } }`.

## 8. Validation rules

| Rule | Error |
|---|---|
| `participantName`, `emergencyContactName`, `emergencyContactPhone`, `relationship` are required | 400 `Add the participant name, emergency contact name, phone, and relationship.` |
| Empty `medicalConditions` or `allergies` | Saved as `None` |

## 9. Business logic

- One booking has a maximum of one waiver (unique `bookingId`). A booking with many joiners still has one waiver.
- A second submit replaces the first waiver.
- The checklist state is kept in React state only. The page does not save it to the server or to `localStorage`. A page reload resets the checklist. **Verified** by reading the page.
- The assembly tab shows fixed text from the page source. It is not data from the database. The text says that a Viber or WhatsApp group opens 48 hours before jump-off.
- The joiner list makes one manifest entry for each joiner name in each booking of a batch.
- Check-in is for the whole booking, not for each joiner.

## 10. Error handling

- 500 `We couldn’t save your waiver. Try again.`
- `submitWaiver` throws `Booking not found.` if the booking does not exist.

## 11. Dependencies

- [Booking management](booking-management.md)
- [Departure schedules](departure-schedules.md)

## 12. Known limitations

- Only one waiver for each booking, not one for each joiner.
- Check-in is for each booking, not for each joiner.
- Assembly information is fixed text. Itinerary data is **not yet implemented**.
- The waiver has medical data. Access is limited to the owner and staff. Encryption at rest is **not documented**.
- The page name in the admin menu is "Joiner list", but the URL is `/admin/coordinators`.
