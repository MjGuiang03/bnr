# Adventure management module

## 1. Overview

An adventure is a trip product, for example "Mt. Pulag Sea of Clouds". Admins make and edit adventures. Visitors and travelers see active adventures.

## 2. Responsibilities

- Show adventures on the landing page, the home page, the list page, and the detail page.
- Filter by category and difficulty. Search by text.
- Let admins make, edit, hide, feature, and delete adventures.
- Keep the cover photo, gallery photos, and one highlight video.

## 3. Source files

| File | Content |
|---|---|
| `src/app/(public)/page.tsx` | Landing page with adventures and landing videos. Rendered on the server and cached ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)). |
| `src/app/(member)/(shell)/home/page.tsx` | Rows of adventures by category, for logged-in users |
| `src/app/(public)/adventures/page.tsx` | Explore, rendered on the server with the open trips. `ExploreTrips.tsx` filters by category and difficulty, searches, sorts and shows 12 cards a page in the browser. Reads `?category=`. |
| `src/app/(public)/adventures/[id]/page.tsx` | Trip page, rendered on the server, with its title, description and cover photo as metadata. Content in `TripDetails.tsx`, gallery in `TripGallery.tsx`, booking modal in `TripBooking.tsx` (`?book=1`). A closed or deleted trip renders `TripFallback.tsx` (staff preview). |
| `src/backend/data/publicPages.ts` | Server reads of the public pages: open trips without drivers, videos, bookable departures |
| `src/app/admin/adventures/page.tsx` | Admin list (12 cards a page, search and category filter in the browser), create modal, departure batches. Reads `getAllAdventures(false)`, `getAllDepartureBatches` and `getStaffOptions`. |
| `src/app/admin/adventures/[id]/page.tsx` | Admin trip page: departures, joiner lists, drivers, pickup points, jump-off, details. One read: `getAdventureAdminView`. |
| `src/app/admin/adventures/[id]/edit/page.tsx` | Admin edit form and delete. Opens from the cached trip (`getAdventureById`). |
| `src/frontend/components/admin/TripForm.tsx` | Form fields. Loads only when "Add adventure" is opened. |
| `src/frontend/components/admin/tripDraft.ts` | `TripDraft`, `emptyTripDraft`, `tripDuration`, and `cleanDrivers`, `cleanPickups`, `cleanJumpOff`, which drop empty values before saving |
| `src/frontend/components/admin/TripLogisticsFields.tsx` | `MeetupFields` (pickup points and jump-off) and `DriverFields` (staff only). Used by the create form and the edit form. |
| `src/frontend/data/tripCache.ts` | After a write, puts the saved trip or departure into the other cached admin reads (list, trip page, edit form) |
| `src/frontend/components/admin/AdventureMediaFields.tsx` | Photo and video upload to R2 |
| `src/frontend/components/adventures/AdventureCard.tsx`, `AdventureCardMedia.tsx`, `CardCover.tsx`, `CardRow.tsx`, `AdventureGallery.tsx` | Display components |
| `src/shared/types/index.ts` | `Adventure` type, `durationText` |
| `prisma/seed.mjs` | Sample adventures |

## 4. Important functions

| Function | Behavior |
|---|---|
| `getAllAdventures(activeOnly = true)` | Returns adventures that are not soft-deleted. The RPC handler forces `activeOnly = true` for users who are not staff. |
| `getAdventureById(id)` | The RPC handler returns `null` for an inactive adventure if the user is not staff. |
| `getAdventureAdminView(id)` | The trip, its departures and its bookings that are not cancelled, with each booker's contact. Admin only. |
| `createAdventure(adventure, userId)` | Saves allowed fields. `coordinatorId` falls back to the admin's ID. |
| `updateAdventure(id, updates)` | Saves allowed fields. Returns `null` on error or for a soft-deleted trip. |
| `deleteAdventure(id)` | Soft delete: sets `deletedAt`, `active = false`, `featured = false`. The row stays. [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md) |
| `durationText(a)` | Returns `durationLabel`, or the duration in hours. |
| `tripDuration(draft)` | Makes the label ("4–6 hrs" or "2D/1N") and the minutes from the form. |

## 5. Database dependencies

Table `Adventure`. Child tables: `DepartureBatch`, `Booking`, `Review`, `Video`.

## 6. API endpoints

All adventure access uses RPC. See [RPC reference](../api/rpc-reference.md).

| RPC function | Access |
|---|---|
| `getAllAdventures` | Public (inactive only for staff) |
| `getAdventureById` | Public (inactive only for staff) |
| `createAdventure` | Admin. Audit log `Created adventure`. |
| `updateAdventure` | Admin. Audit log `Updated adventure`. |
| `deleteAdventure` | Admin. Audit log `Deleted adventure`. |
| `getAdventureAdminView` | Admin |
| `getStaffOptions` | Staff. Leader picker of the create form. |
| `getAdventureOptions` | Admin. `{ id, title }` of every trip that is not deleted, for the trip picker of `/admin/videos`. |

## 7. Inputs and outputs

Input fields: see `ADVENTURE_FIELDS` in [database operations](../database/database-operations.md#input-filter).
Output: the `Adventure` type.

## 8. Validation rules

The RPC handler checks the fields with `adventureSchema` (create) and `adventureUpdateSchema` (update) in `src/shared/validation/schemas.ts`. The admin forms use the same rules in the browser. Detailed form rules are **not documented** here; read the schema file.

| Rule | Error |
|---|---|
| Jump-off: every part is optional, but a time or notes need a place | `Enter the jump-off point, or clear the time and notes.` |
| An open trip (`active` not `false`) needs at least one packing checklist item (`requirements`) | `Add at least one packing checklist item to publish.` |
| An open trip needs at least one pickup point | `Add at least one pickup point to publish.` |
| An open trip needs the jump-off point (`jumpOff.place`) | `Enter the jump-off point to publish.` |

The last three rules are `withPublishRules` in `src/shared/validation/schemas.ts`. A draft (`active: false`) can leave these fields empty. The forms check them in the browser. The RPC handler checks them with `publishCheckSchema`:

- `createAdventure`: on the new trip.
- `updateAdventure`: on the stored trip with the changes, when the changes include `active`, `requirements`, `pickupPoints`, or `jumpOff`. Other changes, for example `featured`, are not checked.

## 9. Business logic

- `active = false` hides the adventure from travelers. Staff still see it.
- `featured` marks an adventure for special display.
- `imageUrl` is the cover. `images` holds more photos. In the admin editor, the first photo becomes `imageUrl` (code comment).
- `price` is the price for one joiner. A departure batch can have a different price.
- `maxParticipants` is the default seat limit for new departures.
- When an admin makes an adventure with dates, the page makes one departure batch for each date. The batch uses the adventure's `maxParticipants` and `price`.
- `location` is the destination. It is free text. No separate destination data exists.
- `requirements` is the "Packing checklist" in the admin forms. Travelers see it on the trip page and as the checklist on the trip prep page (`/bookings/:id/prep`).
- The admin forms group the packing checklist, the pickup points, and the jump-off in one section, "Packing & assembly". This is the name that travelers see in My bookings.
- A new trip starts with an empty packing checklist. The form offers quick-add suggestions.
- `pickupPoints` and `jumpOff` are shown to travelers. `drivers` is for staff only.
- If the "Open for booking" switch in the admin list fails, for example because of the publish rules, the list shows the error above the table.
- Clearing every jump-off field saves `{}`. Travelers then see "Jump-off details for this trip aren’t posted yet."

## 10. Error handling

- RPC returns `403 Administrator access required.` for create, update, and delete by non-admins.
- Admin pages show messages from `friendlyError` and `LoadError`.

## 11. Dependencies

- [Departure schedules](departure-schedules.md)
- [Media](media-management.md)
- [Booking management](booking-management.md)

## 12. Known limitations

- Trips that were open before the publish rules stay open. The rules apply when such a trip is next saved in the edit form or turned on again.
- The admin pages cannot restore a deleted trip. To restore it, set `deletedAt` to null in the database.
- `coordinatorId` has no foreign key.
- Reviews are not shown on the detail page. [KI-18](../debugging/known-issues.md#ki-18)
- No destination entity, no itinerary, no map. See [module index](README.md#modules-that-do-not-exist).
