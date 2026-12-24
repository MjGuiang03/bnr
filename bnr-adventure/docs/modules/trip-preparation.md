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
| `src/app/(member)/bookings/[id]/prep/page.tsx` | Tabs: `checklist`, `assembly`, `waiver`. One read (`getBookingPrep`). Saves the waiver once, with RPC `submitWaiver`. |
| `src/frontend/components/admin/TripLogisticsFields.tsx` | Admin fields for pickup points and the jump-off |
| `src/app/admin/coordinators/page.tsx` | "Joiner list" page: one departure at a time (`getDepartureManifest`), waivers, check-in. A check-in shows at once and goes back, with a message, when it fails (for example offline). |
| `src/app/api/bookings/[id]/waiver/route.ts` | `GET`, `POST` |
| `src/backend/data/prisma/` | `submitWaiver`, `getWaiverByBookingId`, `getAllWaivers`, `getDepartureManifest`, `toggleBookingCheckIn` |

## 4. Important functions

| Function | Behavior |
|---|---|
| `submitWaiver(data)` | Upserts the waiver on `bookingId`. Sets `signedAt` again on update. Sets `Booking.waiverSigned = true`. |
| `toggleBookingCheckIn(id, checkedIn)` | Sets `Booking.checkedIn`. |

## 5. Database dependencies

`BookingWaiver`, `Booking.waiverSigned`, `Booking.checkedIn`.

The prep page also reads data that admins set:

| Shown as | Source | Set in |
|---|---|---|
| Packing checklist ("What to bring") | `Adventure.requirements` | Trip form, "Packing & assembly" section, "Packing checklist" |
| Pickup points | `Adventure.pickupPoints`, sorted by time with `sortPickups` | Trip form, "Packing & assembly" section, "Pickup points" |
| Jump-off | `Adventure.jumpOff` | Trip form, "Packing & assembly" section, "Jump-off" |

An open trip must have the first three. Only a draft can leave them empty. See [Adventure management](adventure-management.md#8-validation-rules).
| Coordinator | `DepartureBatch.coordinatorName` of the booking's departure | Departure dates |
| Trail emergency hotline | `SystemConfig.emergencyHotline` | Settings |

## 6. API endpoints

| Method | Path or RPC | Access |
|---|---|---|
| GET | `/api/bookings/:id/waiver` | Owner or staff |
| POST | `/api/bookings/:id/waiver` | Owner or staff |
| RPC | `getWaiverByBookingId`, `submitWaiver` | Owner or staff |
| RPC | `getAdventureById`, `getDepartureBatchById`, `getSystemConfig` | Public. `getAdventureById` returns `null` for an inactive trip if the user is not staff. |
| RPC | `getAllWaivers` | Staff |
| RPC | `getDepartureManifest` | Staff |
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
- The checklist items are the trip's `requirements`. The ticks are saved in `localStorage` under `bnr-packing-<bookingId>`, on that device only. A tick for an item that the admin removed is not counted.
- With no `requirements`, the checklist tab says the gear list is not posted yet. Pickup points and the jump-off have the same kind of message.
- The assembly tab shows the pickup points, the jump-off, the coordinator, and the hotline from the table in section 5. Each place has an "Open in Google Maps" link (a Maps search for the place text).
- The coordinator block is shown only when the booking has a departure. The hotline is shown only when Settings has one.
- The text that a Viber or WhatsApp group opens 48 hours before jump-off is fixed text in the page source.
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
- Itinerary data is **not yet implemented**.
- Checklist ticks are not synced between devices.
- The pickup points and the jump-off belong to the trip, not to one departure. All departures of a trip show the same ones.
- The waiver has medical data. Access is limited to the owner and staff. Encryption at rest is **not documented**.
- The page name in the admin menu is "Joiner list", but the URL is `/admin/coordinators`.
