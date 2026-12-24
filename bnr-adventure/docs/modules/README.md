# Module index

The application has no module folders. A "module" in these documents is a group of pages, API endpoints, and data functions for one business area.

## Modules that exist

| Module | Main tables | Main files | Document |
|---|---|---|---|
| Authentication | `User`, `AuthToken` | `src/backend/auth/session.ts`, `src/app/api/auth/*`, `src/proxy.ts` | [authentication.md](authentication.md) |
| User management | `User` | `src/app/admin/users/page.tsx`, `src/app/api/admin/users/route.ts`, `src/app/(member)/(shell)/settings/page.tsx` | [user-management.md](user-management.md) |
| Adventure management | `Adventure` | `src/app/admin/adventures/*`, `src/app/(public)/adventures/*`, `src/frontend/components/admin/TripForm.tsx` | [adventure-management.md](adventure-management.md) |
| Departure schedules | `DepartureBatch` | `src/app/admin/adventures/page.tsx`, `src/frontend/components/bookings/BookingForm.tsx` | [departure-schedules.md](departure-schedules.md) |
| Booking management | `Booking` | `src/app/api/bookings/*`, `src/frontend/components/bookings/BookingForm.tsx`, `src/app/(member)/(shell)/my-bookings/page.tsx` | [booking-management.md](booking-management.md) |
| Payment management | `PaymentReceipt`, `SystemConfig` | `src/app/(member)/bookings/[id]/payment/page.tsx`, `src/app/admin/bookings/page.tsx` | [payment-management.md](payment-management.md) |
| Trip preparation | `BookingWaiver`, `Booking.checkedIn` | `src/app/(member)/bookings/[id]/prep/page.tsx`, `src/app/admin/coordinators/page.tsx` | [trip-preparation.md](trip-preparation.md) |
| Notifications and announcements | `Notification`, `Announcement` | `src/app/(member)/(shell)/notifications/page.tsx`, `src/app/admin/announcements/page.tsx` | [notification-management.md](notification-management.md) |
| Media and videos | `Video` | `src/backend/services/r2.ts`, `src/app/api/media/*`, `src/app/admin/videos/page.tsx` | [media-management.md](media-management.md) |
| Reviews, saved adventures, support | `Review`, `User.savedAdventureIds`, `SupportTicket` | `src/app/(member)/(shell)/my-bookings/page.tsx`, `src/app/(member)/(shell)/saved/page.tsx`, `src/app/(member)/(shell)/support/page.tsx` | [community-and-support.md](community-and-support.md) |
| Administration | `AuditLog`, `SystemConfig`, all | `src/app/admin/*`, `src/shared/lib/revenue.ts` | [admin-management.md](admin-management.md) |

## Modules that do not exist

| Requested area | Status | What exists |
|---|---|---|
| Destination management | **Not yet implemented** | `Adventure.location` is a text field. No destination table, page, or API. |
| Itinerary management | **Not yet implemented** | No itinerary, day plan, or activity table. The departure batch gives departure and return dates only. The prep page has fixed assembly information. See [trip preparation](trip-preparation.md). |
| Maps and geolocation | **Not yet implemented** | `Adventure.coordinates` is in the TypeScript type only. No database column. |
| Online payment gateway | **Not yet implemented** | Manual payment only. |
| Email notifications for bookings | **Not yet implemented** | Email is only for password reset and verification. |
| Coordinator workspace | **Not yet implemented** | The role exists. The server gives staff access. No pages are open to coordinators. See [KI-04](../debugging/known-issues.md#ki-04). |

## Module dependencies

```mermaid
flowchart LR
  AUTH[Authentication] --> USER[User management]
  AUTH --> BOOK[Booking]
  ADV[Adventure] --> SCHED[Departure schedules]
  ADV --> BOOK
  SCHED --> BOOK
  BOOK --> PAY[Payment]
  BOOK --> PREP[Trip preparation]
  PAY --> NOTIF[Notifications]
  ADMIN[Administration] --> ADV
  ADMIN --> PAY
  ADMIN --> USER
  ADMIN --> NOTIF
  MEDIA[Media] --> ADV
  MEDIA --> PAY
  COMM[Reviews and support] --> BOOK
  COMM --> NOTIF
```
