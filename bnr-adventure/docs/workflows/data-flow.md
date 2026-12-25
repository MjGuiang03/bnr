# Data flow

## Pages and the database

```mermaid
flowchart LR
  subgraph Browser
    Page --> DBTS[src/frontend/data/client.ts]
    Page --> HOOKS[src/frontend/data/hooks.ts<br/>SWR cache in memory]
    HOOKS --> DBTS
    DBTS --> REM[src/frontend/data/rpc.ts]
    Page --> F[fetch REST]
    REM --> CACHE[(localStorage<br/>bnr-current-user<br/>display only)]
  end
  REM -->|POST /api/rpc| RPC[api/rpc/route.ts]
  F -->|/api/bookings, /api/auth, ...| REST[REST routes]
  SPAGE[Public pages /, /adventures,<br/>/adventures/:id<br/>rendered on the server] --> PUB[src/backend/data/publicPages.ts]
  PUB --> CACHED[src/backend/data/cached.ts<br/>Next.js data cache]
  CACHED --> DATA
  RPC --> DATA[src/backend/data/index.ts]
  REST --> DATA
  DATA --> PRISMA[src/backend/data/prisma/]
  PRISMA --> PG[(PostgreSQL)]
```

- One source of truth: PostgreSQL.
- The browser keeps only the user profile in `localStorage` (`bnr-current-user`). It is for display. The server never trusts it.
- SWR keeps the results of reads in memory for the open tab. It shows them at once and refreshes them in the background. Logout and any 401 response clear it ([ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md)).
- The cookie `bnr-token` carries the identity on each request.
- The public pages `/`, `/adventures` and `/adventures/:id` read on the server, through the server cache, and are sent as HTML. The HTML is kept and made again at most every 5 minutes, or at once when a write drops a cache tag ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)).

## Data that each page reads

| Page | Data |
|---|---|
| `/` | Adventures (active), landing videos, read on the server |
| `/adventures` | Adventures (active), read on the server |
| `/home` | `getAllAdventures(true)`, `getAllDepartureBatches` (both cached on the server) |
| `/adventures/:id` | One adventure, its adventure videos and its bookable batches, read on the server. The booking form asks for the batches again (`getDepartureBatchesByAdventure`). A closed trip: `getAdventureById` and `getAllVideos` in the browser (staff preview). |
| `/bookings/:id`, `/bookings/:id/payment` | `getBookingView(id)`: the booking, its trip, its departure, the emergency hotline. The payment form also reads `getSystemConfig` and, for a booking that holds no seats yet, `getDepartureBatchById` |
| `/bookings/:id/prep` | `getBookingPrep(id)`: `getBookingView` plus the waiver |
| `/my-bookings`, `/profile` | `getMyBookingsView`: own bookings, own reviews, the photo and location of each booked trip, the seats of departures with unpaid bookings |
| `/saved` | `getAllAdventures(true)`, `getSavedAdventureIds` (shared with the adventure cards) |
| `/support` | `getSystemConfig`, `getAllSupportTickets(userId)` |
| `/notifications`, `/admin/notifications` | `listNotifications({ type, page })`: 25 of the user's own notifications, the count of each type, the unread count |
| `/admin` | `getDashboardSummary`: counts, revenue, attention items, the next 8 departures, 6 recent bookings, 4 trips, 3 announcements |
| `/admin/reports` | `getReportsSummary(range)`; `exportBookingsCsv(range)` on Export |
| `/admin/bookings` | `listBookings({ tab, q, page })`: 25 rows, tab counts, verified revenue; `getBookingDetail(id)` when a booking opens |
| `/admin/users` | `listUsers({ role, q, page })`: 25 users, the count of each role |
| `/admin/adventures` | `getAllAdventures(false)`, `getAllDepartureBatches`, `getStaffOptions` (id, name and role of admins and coordinators) |
| `/admin/adventures/:id` | `getAdventureAdminView(id)`: the trip, its departures, its bookings with contacts |
| `/admin/adventures/:id/edit` | `getAdventureById(id)`, shared with the trip page |
| `/admin/coordinators` | `getAllDepartureBatches` (shared with `/admin/adventures`), then `getDepartureManifest(batchId)` for the chosen departure |
| `/admin/videos` | `getAllVideos()`; `getAdventureOptions()` when the add form opens |
| `/admin/announcements` | `getAllAnnouncements()`, paged in the browser |
| `/admin/feedback` | `getAllReviews()`, paged in the browser |
| `/admin/support` | `getAllSupportTickets()`, paged in the browser |
| `/admin/settings` | `getSystemConfig()`, read again each time the page opens |
| `/admin/audit-logs` | `listAuditLogs({ category, q, page })`: 25 entries; `exportAuditLogsCsv({ category, q })` on Export |

## Data copied between records

When a record is made, some values are copied from other records. See [database relationships](../database/database-relationships.md#copied-denormalized-fields).

## Media data

1. The browser uploads the file to R2.
2. The browser saves the public URL in a record (adventure, video, receipt, settings).
3. Pages show the file from the R2 public URL.

If R2 is not set, receipt and QR images are saved as `data:` URLs inside the record.
