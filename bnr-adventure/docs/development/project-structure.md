# Project structure

All paths start from `bnr-adventure/`. Updated 2026-12-18 after the frontend / backend / shared reorganization.

## The rule

`src/` has three code areas. Each has one job, and imports go in one direction only:

| Folder | Runs in | Can import from | Must not import from |
|---|---|---|---|
| `src/frontend/` | Browser (`'use client'` pages and components) | `shared/` | `backend/` |
| `src/backend/` | Server only (API routes, middleware) | `shared/` | `frontend/` |
| `src/shared/` | Both | `shared/` only | `frontend/`, `backend/` |
| `src/app/` | Next.js routes | all three. Pages use `frontend/`, `app/api/*` uses `backend/`. | |

Where to look when debugging:

- A screen looks or acts wrong: `src/app/(group)/<page>` then `src/frontend/components/<area>/`.
- Data is wrong: `src/app/api/rpc/route.ts` then `src/backend/data/prisma/<domain>.ts`.
- Login, session or permission problem: `src/backend/auth/`.
- Upload problem: `src/backend/services/r2.ts` and `src/shared/config/uploadLimits.ts`.

## Repository layout

```text
BNR/                      Git root
├── README.md             Old project README (copy of bnr-adventure/README.md)
├── package.json          Only autoprefixer. Not used by the application.
└── bnr-adventure/        The application
    ├── docs/             This documentation
    ├── prisma/           Database schema, migrations, seed
    ├── src/              Application source (see below)
    ├── PRODUCT.md        Product description (users, purpose, principles)
    ├── README.md         Old README. Partly out of date. See KI-10.
    ├── next.config.js    Next.js configuration (security headers, image hosts, redirects of old URLs)
    ├── tailwind.config.ts
    ├── postcss.config.js
    ├── tsconfig.json     `@/*` maps to `src/*`
    ├── .env.example      Template for environment variables
    └── skills-lock.json  Lock file for AI assistant skills. Not used by the application.
```

```text
src/
├── app/                        Routes only. Folders in (parens) are route groups: they do not change URLs.
│   ├── (public)/               /, /adventures, /adventures/:id (rendered on the server)
│   ├── (auth)/                 /forgot-password, /reset-password
│   ├── (member)/               /bookings/:id/*, and in (shell)/: /home, /my-bookings, /notifications, /profile, /saved, /settings, /support
│   ├── admin/                  /admin/* (admin only, checked by middleware)
│   ├── api/                    Backend HTTP entry points (REST + /api/rpc)
│   └── layout.tsx, error.tsx, loading.tsx, not-found.tsx, globals.css
├── frontend/                   Browser code
│   ├── components/
│   │   ├── ui/                 Generic building blocks
│   │   ├── layout/             App frame: shell, header, sidebar, footer
│   │   ├── auth/               Login and registration UI
│   │   ├── adventures/         Adventure cards, rows, gallery
│   │   ├── bookings/           Booking form
│   │   └── admin/              Admin-only widgets
│   ├── data/                   How pages read and write data
│   ├── hooks/                  React hooks
│   └── lib/                    Browser helpers
├── backend/                    Server-only code
│   ├── auth/                   Passwords, session cookie, email tokens, route guards
│   ├── data/                   Server data facade + Postgres implementation (one file per domain)
│   ├── db/                     Prisma client
│   ├── http/                   Rate limiting
│   └── services/               Email (Resend), file storage (Cloudflare R2)
├── shared/                     Code safe in browser and server
│   ├── config/                 Feature switches, upload limits, page sizes
│   ├── lib/                    Pure helpers (revenue maths, seats, trip dates, review rules)
│   └── types/                  All shared TypeScript types
└── proxy.ts                    Guards /admin/*, sends signed-in users from / (was middleware.ts)
```

## `prisma/`

| Path | Purpose |
|---|---|
| `prisma/schema.prisma` | Data model for PostgreSQL. 14 models and 1 enum. See [database schema](../database/database-schema.md). |
| `prisma/migrations/20261216130053_init/` | First migration. Makes all tables except `AuthToken`. |
| `prisma/migrations/20261216130424_qr_codes_review_booking_indexes/` | Adds `Review.bookingId`, QR URL columns, and 3 indexes. |
| `prisma/migrations/20261216133849_email_auth_tokens/` | Adds `User.emailVerified` and the `AuthToken` table. |
| `prisma/migrations/20261217090000_adventure_gallery/` | Adds `Adventure.images`. |
| `prisma/migrations/20261218000000_idempotency_ratelimit_restrict/` | Idempotency keys, `RateLimit` table, restrictive foreign keys. |
| `prisma/migrations/migration_lock.toml` | Prisma lock file. Do not edit. |
| `prisma/seed.mjs` | Makes the first admin, sample adventures, departures, and settings. |

## `src/app/` (routes)

### Public pages: `src/app/(public)/`

The pages are server components. Their HTML is kept and made again at most every 5 minutes, or at once when a write drops a cache tag they used. They read through `src/backend/data/publicPages.ts` ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)). The files without a URL are their client parts.

| Path | URL | Purpose | Data access |
|---|---|---|---|
| `page.tsx` | `/` | Landing page for visitors. `src/proxy.ts` sends signed-in users to `/home` or `/admin` before it loads. | `getPublicTrips`, `getLandingVideos` (server) |
| `LandingAuth.tsx` | | The login panel (`AuthModal`, loaded on first use) and the buttons that open it. Opens on `?auth=login` or `?auth=signup`, with `?next=`. | `POST /api/auth/login`, `POST /api/auth/register` |
| `adventures/page.tsx` | `/adventures` | Explore: every open trip. | `getPublicTrips` (server) |
| `adventures/ExploreTrips.tsx` | | Search, category, grade, sort and 12 cards a page, in the browser. Reads `?category=`. | none |
| `adventures/[id]/page.tsx` | `/adventures/:id` | Trip page and its metadata. Open trips are made at build time. An unknown id answers 404. | `getTripPage`, `getTripVideos`, `getBookableDepartures` (server) |
| `adventures/[id]/TripDetails.tsx` | | The trip page's content. | none |
| `adventures/[id]/TripBooking.tsx` | | "Book now" buttons and the booking dialog (`BookingForm`, loaded on first use). `?book=1` opens it. | through `BookingForm` |
| `adventures/[id]/TripGallery.tsx` | | The cover photo in the HTML, then `AdventureGallery` once the page runs in the browser. | none |
| `adventures/[id]/TripFallback.tsx` | | A closed or deleted trip: staff preview it, other users see "Expedition not found". | `getAdventureById`, `getAllVideos` |
| (no file) | `/book/:id` | Old URL. `redirects()` in `next.config.js` sends it to `/adventures/:id?book=1` (307). | none |

### Auth pages: `src/app/(auth)/`

| Path | URL | Purpose | Data access |
|---|---|---|---|
| (no file) | `/login` | Old URL. `redirects()` in `next.config.js` sends it to `/?auth=login`, which opens the login panel. `?next=` passes through. | none |
| (no file) | `/register` | Old URL. Sent to `/?auth=signup` (the sign-up panel) the same way. | none |
| `forgot-password/page.tsx` | `/forgot-password` | Ask for a reset link. | `POST /api/auth/forgot-password` |
| `reset-password/page.tsx` | `/reset-password` | Set a new password with a token. | `POST /api/auth/reset-password` |

### Member pages: `src/app/(member)/`

Seven pages are in the route group `(shell)/`. Its `layout.tsx` mounts `AppHeader`, `AppSidebar` and the sign-in check once, so moving between these pages keeps the frame and makes no new session request. The booking pages in `bookings/` are outside the group and have no sidebar.

| Path | URL | Purpose | Data access |
|---|---|---|---|
| `(shell)/layout.tsx` | the seven pages below | Header, sidebar, sign-in check (`useMemberGuard`). Sends signed-out users to the login panel (`/?auth=login&next=`) and admins to `/admin`. | `GET /api/auth/me` through `useSession` |
| `(shell)/home/page.tsx` | `/home` | Start page for logged-in users. Adventure rows by category; search keeps up with typing. | `getAllAdventures`, `getAllDepartureBatches` (cached) |
| `bookings/[id]/page.tsx` | `/bookings/:id` | Booking voucher and status. | `getBookingView` (booking, trip, departure and hotline in one read) |
| `bookings/[id]/payment/page.tsx` | `/bookings/:id/payment` | Payment instructions and receipt upload (`PaymentForm`). | `getBookingView`, `getSystemConfig`, `getDepartureBatchById` (seats), `POST /api/media/presign`, `POST /api/bookings/:id/payment` |
| `bookings/[id]/prep/page.tsx` | `/bookings/:id/prep` | Packing checklist, assembly details, waiver form. | `getBookingPrep` (`getBookingView` plus the waiver), `submitWaiver` |
| `(shell)/my-bookings/page.tsx` | `/my-bookings` | The user's bookings by tab, 25 a page. Review ("Summit Logbook") form. The payment form loads when needed. | `getMyBookingsView`, `createReview` |
| `(shell)/saved/page.tsx` | `/saved` | Saved adventures, 12 a page. A removed trip leaves at once. | `getAllAdventures`, `getSavedAdventureIds` (shared with the adventure cards), `toggleSavedAdventure` |
| `(shell)/notifications/page.tsx` | `/notifications` | Notification list (`NotificationCenter`), 25 a page. | `listNotifications`, `markNotificationAsRead`, `markAllNotificationsAsRead` |
| `(shell)/profile/page.tsx` | `/profile` | Profile summary and booking counts. | `getMyBookingsView` (shared with `/my-bookings`) |
| `(shell)/settings/page.tsx` | `/settings` | Edit profile, change password, notification switches, download or delete the account. Each card keeps its own fields. | `updateUser`, `updateNotificationPrefs`, `POST /api/auth/password`, `POST /api/account/delete` |
| `(shell)/support/page.tsx` | `/support` | FAQ search, contact details, inquiry form, own tickets 25 a page. | `getSystemConfig`, `getAllSupportTickets(userId)`, `createSupportTicket` |

### Root files: `src/app/`

| Path | Purpose |
|---|---|
| `layout.tsx` | Root layout. Fonts, metadata, `DataProvider` (SWR cache), `MobileShell`. |
| `error.tsx`, `not-found.tsx`, `loading.tsx` | Error, 404, and loading screens. |
| `globals.css` | Global styles and CSS variables (font sizes for phones). |

### Admin pages: `src/app/admin/`

The middleware lets only `ADMIN` users open these pages.

| Path | URL | Purpose |
|---|---|---|
| `layout.tsx` | `/admin/*` | Admin layout, side menu, top bar. Renders at once from the cached profile; `useSession` confirms it with `GET /api/auth/me`. |
| `page.tsx` | `/admin` | Dashboard: counts, revenue, seats on the next departures, recent bookings. One request (`getDashboardSummary`). |
| `reports/page.tsx` | `/admin/reports` | Revenue and booking reports for a period (`getReportsSummary`, `exportBookingsCsv`). |
| `adventures/page.tsx` | `/admin/adventures` | Adventure cards, 12 a page, search and category filter; create form (`TripForm`, loaded when opened) and departure dialog. Supports `?addDates=<id>`. |
| `adventures/[id]/page.tsx` | `/admin/adventures/:id` | One trip: details, departures, joiner lists (`getAdventureAdminView`). Date status and removal. |
| `adventures/[id]/edit/page.tsx` | `/admin/adventures/:id/edit` | Edit or delete one adventure. Opens from the cached trip. |
| `bookings/page.tsx` | `/admin/bookings` | Bookings and payment review, 25 rows a page from the server (`listBookings`), search, booking dialog (`getBookingDetail`). Supports `?tab=review` and `?booking=<id>`. |
| (no file) | `/admin/payments` | Old URL. `redirects()` in `next.config.js` sends it to `/admin/bookings?tab=review` (307) before any page runs. |
| `coordinators/page.tsx` | `/admin/coordinators` | "Joiner list": one departure at a time (`getDepartureManifest`), 25 joiners a page (printing lists them all), search, check-in that shows at once. |
| `videos/page.tsx` | `/admin/videos` | Upload and manage videos: 12 a page by placement, show or hide at once, trip picker from `getAdventureOptions`. A video downloads only when played. |
| `users/page.tsx` | `/admin/users` | User list, 25 a page from the server (`listUsers`), search, roles, make accounts. |
| `announcements/page.tsx` | `/admin/announcements` | Publish and delete announcements, 25 a page. A published advisory joins the list; a delete shows at once. |
| `feedback/page.tsx` | `/admin/feedback` | Traveler reviews (admins only): summary, table by trip, 25 reviews a page, search, rating and trip filters (`getAllReviews`). |
| `support/page.tsx` | `/admin/support` | Support tickets, 25 a page, search, status filter (open tickets oldest first). Mark resolved, after a confirm step, shows at once (`getAllSupportTickets`, `resolveSupportTicket`). |
| `audit-logs/page.tsx` | `/admin/audit-logs` | Audit log, 25 entries a page from the server (`listAuditLogs`), search, category filter, CSV export (`exportAuditLogsCsv`). |
| `notifications/page.tsx` | `/admin/notifications` | The admin's own notifications (`NotificationCenter`). |
| `settings/page.tsx` | `/admin/settings` | Organization details, payment accounts, QR images, deposit percent, cancellation policy. The form starts from a fresh `getSystemConfig` read, not the cache; a save puts the result in the cache. |

### API routes: `src/app/api/`

| Path | Methods | Document |
|---|---|---|
| `rpc/route.ts` | POST | [RPC reference](../api/rpc-reference.md) |
| `auth/login/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/register/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/logout/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/me/route.ts` | GET | [Authentication API](../api/authentication-api.md) |
| `auth/password/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/forgot-password/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/reset-password/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/send-verification/route.ts` | POST | [Authentication API](../api/authentication-api.md) |
| `auth/verify-email/route.ts` | GET | [Authentication API](../api/authentication-api.md) |
| `bookings/route.ts` | GET, POST | [API reference](../api/api-reference.md) |
| `bookings/[id]/route.ts` | GET, PUT | [API reference](../api/api-reference.md) |
| `bookings/[id]/payment/route.ts` | GET, POST | [API reference](../api/api-reference.md) |
| `bookings/[id]/waiver/route.ts` | GET, POST | [API reference](../api/api-reference.md) |
| `reviews/route.ts` | GET, POST | [API reference](../api/api-reference.md) |
| `media/presign/route.ts` | POST | [API reference](../api/api-reference.md) |
| `media/route.ts` | DELETE | [API reference](../api/api-reference.md) |
| `admin/users/route.ts` | GET, POST, PUT | [API reference](../api/api-reference.md) |

## `src/frontend/` (browser)

### `frontend/data/`

| File | Import as | Purpose |
|---|---|---|
| `client.ts` | `@/frontend/data/client` | **The only data entry point for pages and components.** Re-exports `rpc.ts`. |
| `rpc.ts` | (via `client.ts`) | Calls `POST /api/rpc`. Also `setCurrentUser`, `getCurrentUser`, `logout`, `RpcError`. `setCurrentUser` tells the SWR cache when the user changes. |
| `swr.tsx` | `@/frontend/data/swr` | `DataProvider` (SWR settings, mounted in the root layout) and `clearDataCache`. Clears all cached data on logout and on a 401 response. |
| `hooks.ts` | `@/frontend/data/hooks` | `useRpc(name, args)` reads an RPC function through SWR (key `[name, ...args]`). `refreshRpc(...names)` reloads cached reads. `updateRpc(name, fn)` changes cached copies after a write. `setRpc(name, args, data)` writes one cached read. `optimistic(apply)` gives the options for an optimistic write that builds on what is on screen. |
| `tripCache.ts` | `@/frontend/data/tripCache` | `tripSaved`, `tripDeleted`, `departuresAdded`, `departureSaved`, `departureRemoved`: keep the cached admin trip reads in step after a write. |
| `bookingCache.ts` | `@/frontend/data/bookingCache` | `useBookingView` (the voucher and payment read), `paymentSent`, `waiverSaved`: keep the cached booking reads (`getMyBookingsView`, `getBookingView`, `getBookingPrep`) in step after a payment or a waiver. |

### `frontend/components/`

| Folder | Files |
|---|---|
| `ui/` | `Dialog.tsx` (modal, bottom sheet on phones), `useConfirm.tsx` (replaces `window.confirm`), `DragScroll.tsx` (drag/wheel/swipe strip), `Pagination.tsx` (the one pager, [ADR-034](../decisions/records/ADR-034-hybrid-pagination-one-pager.md)), `SearchInput.tsx` (search box with a clear button; Escape clears), `ConnectionNotice.tsx` (offline and back-online notice on public and member pages) |
| `layout/` | `MobileShell.tsx` (phone shell: top bar, bottom tabs, "More" sheet), `AppHeader.tsx`, `AppSidebar.tsx`, `Footer.tsx` |
| `auth/` | `AuthModal.tsx` (login/registration panel), `AuthCard.tsx` (frame for password pages), `EmailVerifyNotice.tsx` |
| `adventures/` | `AdventureCard.tsx`, `AdventureCardMedia.tsx`, `CardCover.tsx`, `CardRow.tsx`, `AdventureGallery.tsx` |
| `bookings/` | `BookingForm.tsx` (step 1 of booking: departure, joiner count, names; loaded when the booking dialog first opens) |
| `notifications/` | `NotificationCenter.tsx` (the notification list of `/notifications` and `/admin/notifications`) |
| `legal/` | `LegalModal.tsx` (`LegalLink`: opens the Privacy Policy or Terms), `LegalDialog.tsx` (the dialog, loaded when a link is pointed at, focused or tapped), `LegalText.tsx`, `ConsentCheckbox.tsx` |
| `admin/` | `TripForm.tsx` (adventure form), `tripDraft.ts` (`TripDraft`, `tripDuration`, cleanup before saving), `AdventureMediaFields.tsx` (R2 uploads), `ColumnChart.tsx`, `LoadError.tsx`, `OfflineBanner.tsx` |

### `frontend/hooks/`

| File | Purpose |
|---|---|
| `useSession.ts` | `useSession`: the session from `GET /api/auth/me` through SWR, shared by every component, checked at most once a minute. `useCachedProfile`: the stored profile, read without a hydration mismatch. |
| `useAppAuth.ts` | `useAppAuth`: current user, `logout`, `updateUser`. `useMemberGuard`: sends signed-out users to the login panel (`/?auth=login&next=`) and admins to `/admin`. |
| `useUnreadCount.ts` | Unread count for the bells (SWR, every 60 seconds). `notificationsChanged()` refreshes it. |
| `useSavedTrips.ts` | Saved trips of the signed-in user, shared by every card and `/saved`. `toggle` (the same function on every render) shows the change at once and undoes it on error. |
| `useClientList.ts` | Search, filter, sort and page a list that is already in the browser. Builds the search text once per data change. Search is optional. |
| `useDebouncedValue.ts` | The value after typing stops for 300 ms (for server search). |
| `useUrlSearch.ts` | The query string, read without `useSearchParams`, for links that open something once (`?booking=`, `?addDates=`, `?book=`, `?category=`). |
| `usePhone.ts` | `usePhone`, `isPhone`, `prefersReducedMotion`. |
| `useSheetDrag.ts` | Drag to close a bottom sheet. |
| `useOnline.ts` | `useOnline` (browser online status) and `useConnectionNotice` (online, plus a few seconds of "back online"). |

### `frontend/lib/`

| File | Purpose |
|---|---|
| `friendlyError.ts` | Changes errors into safe messages. |
| `offlinePage.ts` | Installs `public/sw.js` for every visitor (production only), which shows `public/offline.html` when a page can't load. |
| `images.ts` | `canOptimize(src)`: true when `next/image` may resize the link (hosts in `images.remotePatterns`). |
| `idempotencyKey.ts` | Random key per form submit so retries do not duplicate bookings or receipts. |

## `src/backend/` (server only)

### `backend/data/`

| File | Import as | Purpose |
|---|---|---|
| `index.ts` | `@/backend/data` | **The only data entry point for API routes.** Re-exports `prisma/`. |
| `prisma/index.ts` | (via `index.ts`) | Barrel for the Postgres implementation. |
| `cached.ts` | `@/backend/data/cached` | Public reads in the Next.js data cache (tags `adventures`, `videos`, `departures`, `config`) and `invalidate(...tags)` ([ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md)). |
| `publicPages.ts` | `@/backend/data/publicPages` | Reads of the server-rendered public pages, through `cached.ts`: open trips without drivers (`publicTrip`), landing and trip videos, bookable departures, and `getTripPage` (open, hidden or missing). A failed read during `next build` gives an empty page ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)). |
| `prisma/shared.ts` | | Row mapping (`out`, `outAll`, `publicUser`), allowed-field lists, `batchStatus`, `csvField` (one CSV cell; a leading `=`, `+`, `-` or `@` gets a `'`). |
| `prisma/adventures.ts` | | Adventures CRUD. Delete is a soft delete (ADR-024). `getAdventureAdminView` for the admin trip page. |
| `prisma/users.ts` | | Users, login lookup, roles. `listUsers` (one page of `/admin/users`), `getStaffOptions` (leader pickers). |
| `prisma/bookings.ts` | | Booking creation (price and capacity rules), status, stats, check-in. |
| `prisma/payments.ts` | | Payment receipts and verification. |
| `prisma/departures.ts` | | Departure batches. |
| `prisma/notifications.ts`, `announcements.ts`, `waivers.ts`, `reviews.ts`, `savedAdventures.ts`, `auditLogs.ts`, `systemConfig.ts`, `supportTickets.ts`, `videos.ts` | | One domain each. |
| `prisma/reports.ts` | | `getDashboardSummary`, `getReportsSummary`, `exportBookingsCsv`: admin figures worked out on the server. |
| `prisma/bookingList.ts` | | `listBookings` (one page of `/admin/bookings`, tab counts in one query, text search in SQL) and `getBookingDetail`. |
| `prisma/myBookings.ts` | | `getMyBookingsView`: a traveler's bookings, reviews, booked trips and the seats of unpaid departures, in four parallel queries. |

To add a data function: write it in the matching `prisma/<domain>.ts` (the barrels re-export it), add a wrapper in `frontend/data/rpc.ts` if pages call it, then allow it in `app/api/rpc/route.ts`.

### Other backend folders

| File | Purpose |
|---|---|
| `db/prisma.ts` | Single `PrismaClient` instance. Stops with a clear error when `DATABASE_URL` is not set. |
| `auth/session.ts` | JWT session cookie: `signSession`, `readSession`, `setSessionCookie`, `clearSessionCookie`, `isStaff`, `isAdmin`. Edge-safe (used by middleware). |
| `auth/guards.ts` | `requireUser`, `requireAdmin`, `requireOwnBooking`, `deny`. |
| `auth/password.ts` | `hashPassword`, `verifyPassword`. `hasPermission` (not used). |
| `auth/tokens.ts` | One-time email tokens: `issueToken`, `consumeToken`. |
| `http/rateLimit.ts` | Fixed-window rate limiting: `tooMany`, `clientIp`. |
| `services/email.ts` | `sendEmail` through Resend, templates, `appUrl`. |
| `services/r2.ts` | Cloudflare R2: `isR2Configured`, `createR2PresignedUploadUrl`, `deleteR2Object`, `buildR2PublicUrl`. |

## `src/shared/` (browser and server)

| File | Purpose |
|---|---|
| `config/features.ts` | Feature switches: `EMAIL_AUTH_ENABLED`, `PUSH_ENABLED` (from `VAPID_PUBLIC_KEY`). |
| `config/uploadLimits.ts` | `MAX_VIDEO_BYTES` (100 MB), `MAX_IMAGE_BYTES` (10 MB), `uploadSizeError`. |
| `config/pagination.ts` | `ROWS_PER_PAGE` (25) and `CARDS_PER_PAGE` (12) ([ADR-034](../decisions/records/ADR-034-hybrid-pagination-one-pager.md)). |
| `lib/revenue.ts` | `isPaid`, `bookingTotal`, `sumRevenue`, `monthlyRevenue`, `monthToDate`, `peso`. |
| `types/index.ts` | All shared types (`User`, `Adventure`, `Booking`, ...), `UserRole`, `durationText`. Import as `@/shared/types`. |
| `types/views.ts` | Shapes of the composite reads and paged lists (`Paged`, `DashboardSummary`, `ReportsSummary`, `BookingList`, `BookingDetail`, `UserList`, `AuditLogList`, `NotificationList`, `StaffOption`, `AdventureOption`, `AdventureAdminView`, `DepartureManifest`). Re-exported by `types/index.ts`. |
| `lib/tripDate.ts` | Philippine calendar days: `todayPH`, `tripDay`, `addDays`, `daysBetween`, `phParts`, `phDayStart`. |

## Files that are not used

| File or symbol | Note |
|---|---|
| `src/frontend/components/layout/Footer.tsx` | No page imports it. |
| `hasPermission` in `src/backend/auth/password.ts` | Not called. |

## Folders that are not part of the application

| Folder | Content |
|---|---|
| `.claude/` | AI assistant skills and settings. |
| `.impeccable/` | Output of a UI design audit tool. |
| `.next/` | Build output. Do not commit. |
| `node_modules/` | Packages. Do not commit. |
