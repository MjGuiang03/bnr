# Reviews, saved adventures, and support module

This document covers three small features. Each feature has few files.

## Part A: Reviews ("Summit Logbook")

### Overview

A traveler writes a review with a rating (1 to 5) and a comment for a completed trip.

### Source files

| File | Content |
|---|---|
| `src/app/(member)/(shell)/my-bookings/page.tsx` | Review form (`LogbookForm`) in the "Trip History" tab. Reads own reviews from `getMyBookingsView`. The form calls `createReview`; the new review shows at once. |
| `src/app/admin/feedback/page.tsx` | Admin feedback page: summary, table by trip, 25 reviews a page, search, rating and trip filters |
| `src/app/api/reviews/route.ts` | `GET`, `POST` |
| `src/backend/data/prisma/` | `getAllReviews`, `createReview` |

### API

| Method | Path or RPC | Access |
|---|---|---|
| GET | `/api/reviews?adventureId=<id>` | Public. Cached: `public, s-maxage=60, stale-while-revalidate=120`. |
| POST | `/api/reviews` | User |
| RPC | `getAllReviews` | User. Admins get every review; a traveler gets only their own. |
| RPC | `createReview` | User. Sets `userId` and `userName` from the session. |

### Rules

- `adventureId`, `rating`, and a non-empty `comment` are required (REST: 400 `Add a rating and a short comment.`).
- If `bookingId` is given, the booking must belong to the user (REST: 403).
- `createReview` limits the rating to 1–5. A value that is not a number becomes 5.
- `summitDate` defaults to today.
- The page offers the form for trips that it shows as completed (see [booking management](booking-management.md#trip-history-my-bookings)).

### Limitations

- No check that the trip happened. No limit of one review for each booking. [KI-18](../debugging/known-issues.md#ki-18)
- RPC `createReview` does not check the booking owner. [KI-07](../debugging/known-issues.md#ki-07)
- No page shows reviews to other users. The adventure detail page does not read reviews. Verified by search.

## Part B: Saved adventures

### Overview

A user marks adventures to see them later on `/saved`.

### Source files

| File | Content |
|---|---|
| `src/frontend/components/adventures/AdventureCard.tsx` | Save button |
| `src/frontend/hooks/useSavedTrips.ts` | Saved trips of the signed-in user, one request shared by all cards. Saving shows at once and is undone on error. |
| `src/app/(member)/(shell)/saved/page.tsx` | Saved list, 12 a page. Removing a trip shows at once, with Undo. |
| `src/backend/data/prisma/` | `getSavedAdventureIds`, `toggleSavedAdventure` |

### API

| RPC function | Access |
|---|---|
| `getSavedAdventureIds` | Returns `[]` with no session |
| `toggleSavedAdventure(userId, adventureId)` | User. The server ignores the `userId` argument and uses the session. |

### Rules

- The IDs are in `User.savedAdventureIds` (array).
- The toggle reads, then writes. Two fast clicks can lose one change. **Not verified.**

## Part C: Support tickets

### Overview

A user sends a question to the organizer. The support page also shows contact details from the platform settings.

### Source files

| File | Content |
|---|---|
| `src/app/(member)/(shell)/support/page.tsx` | FAQ search, contact details, ticket form, own tickets (25 a page). A sent inquiry joins the list without a reload. |
| `src/app/admin/support/page.tsx` | Admin ticket list: 25 a page, search, status filter, mark resolved (shows at once, goes back if the server refuses) |
| `src/backend/data/prisma/` | `getAllSupportTickets`, `createSupportTicket`, `resolveSupportTicket` |

### API

| RPC function | Access |
|---|---|
| `getAllSupportTickets(userId?)` | User: own tickets. Staff: the given user, or all if no argument. |
| `createSupportTicket(ticket)` | User. `userId`, `userName`, `userEmail` come from the session. |
| `resolveSupportTicket(id)` | Staff |

### Rules

- A new ticket has status `open`.
- Each `ADMIN` gets a notification `New support inquiry` (type `coordinator`).
- `bookingId` is optional.

### Limitations

- No admin page lists or resolves tickets. `resolveSupportTicket` has no caller in the UI. Admins see only the notification. [KI-03](../debugging/known-issues.md#ki-03)
- No reply function. Answers go outside the platform (email or phone). **Not verified.**
