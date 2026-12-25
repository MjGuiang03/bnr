# Changelog

The project has no version tags and no release process. `package.json` shows `1.0.0` in all commits. The entries below use the git commit dates, not release versions. Each entry is a summary from `git show --stat` and from the code. It is not a complete list of changes.

Format: each entry has the sections Added, Changed, Fixed, Removed, Technical Changes, and Related Decisions. An empty section is left out.

## [Unreleased] - branch `perf` on 2026-12-24

### Removed
- Browser-storage mode: `src/shared/localStore/` (demo data and a browser copy of every data function), `src/shared/lib/cache.ts`, `initializeSampleData`, `upsertBookingLocal` and the `NEXT_PUBLIC_USE_DATABASE` switch. All data is in PostgreSQL.
- Login no longer accepts a password stored as plain text.
- The in-memory rate-limit store. Counters are always in the `RateLimit` table.
- `AdminShellSkeleton`, `HeaderSkeleton` and `SidebarSkeleton`: the admin and member frames now render at once.
- `src/app/admin/payments/page.tsx`. The old URL `/admin/payments` is a redirect in `next.config.js`, so no function runs for it.
- RPC functions that returned whole tables and that no page calls any more: `getAllBookings`, `getAllUsers`, `getAllPaymentReceipts`, `getAllWaivers`, `getAllNotifications` and `getAllAuditLogs`. The data functions `getAllPaymentReceipts`, `getAllWaivers`, `getAllNotifications` and `getAllAuditLogs` went with them; `getAllBookings` and `getAllUsers` stay for `GET /api/bookings` and `GET /api/admin/users`.
- `src/frontend/components/admin/AdminTodo.tsx` and the `NEXT_PUBLIC_ENABLE_ADMIN_TODO` switch. No page used the component; the dashboard shows the same "Needs attention" items from `getDashboardSummary`.
- `FeaturedTripsSkeleton`: the landing page is rendered on the server and no longer shows it.
- `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx` and `src/app/(public)/book/[id]/page.tsx`. `/login`, `/register` and `/book/:id` are redirects in `next.config.js`, so no function runs for them.
- The infinite scroll of Explore on phones, and the old Explore pager.

### Added
- Migration `20261225000000_perf_indexes`: indexes for the admin lists (bookings, receipts, users, audit log), inboxes, reviews, support tickets and a trip's departures.
- `GET /api/media/receipt?id=`: opens one receipt image after an access check.
- Server cache for public reads (`src/backend/data/cached.ts`, [ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md)).
- SWR in the browser: `DataProvider` in the root layout (`src/frontend/data/swr.tsx`), and `useRpc`, `refreshRpc` and `updateRpc` in `src/frontend/data/hooks.ts`.
- `useSession` (`src/frontend/hooks/useSession.ts`): one shared session check for every component.
- Member shell layout `src/app/(member)/(shell)/layout.tsx`: header, sidebar and sign-in check for the seven member pages.
- Building blocks for lists: `Pagination` (the one pager design, [ADR-034](../decisions/records/ADR-034-hybrid-pagination-one-pager.md)), `SearchInput`, `useClientList`, `useDebouncedValue`, and the page sizes in `src/shared/config/pagination.ts`.
- RPC `getMyBookingsView`, `getBookingView` and `getBookingPrep`: one read each for `/my-bookings` and `/profile`, for the voucher and payment pages, and for the prep page.
- `useSavedTrips`: the saved trips of the signed-in user, shared by every adventure card.
- `src/backend/data/publicPages.ts`: the reads of the server-rendered public pages, through the server cache ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)).
- Metadata for each trip page (title, description, and the cover photo for link previews) and for Explore.
- Time limit on reads: an RPC read (`get…`, `list…`) gives up after 20 s, and the session check after 15 s. The page then shows "This is taking too long. Check your connection and try again." with its retry button, and SWR retries. Writes have no limit, because a write that is cut off may still have been saved, and a receipt upload can take minutes on a slow connection.
- `ConnectionNotice`: public and member pages say when the connection drops ("You're offline. You can still read this page, but changes won't save until you reconnect.") and when it returns. Admin pages keep `OfflineBanner`. Both use `useConnectionNotice` in `src/frontend/hooks/useOnline.ts`.
- Offline page: `public/sw.js` is installed for every visitor (production only, `src/frontend/lib/offlinePage.ts`). When a page can't load without a connection it shows `public/offline.html`, which reloads the page by itself once the connection returns. The worker saves nothing else, so pages and data always come from the network.

### Changed
- Receipt lists no longer carry the receipt image. Each receipt's `receiptUrl` is `/api/media/receipt?id=<id>`, so an inline receipt (up to 5 MB) loads only when someone opens it.
- `getSystemConfig` is a plain read. It creates the settings row only the first time, instead of writing on every page load.
- The Prisma client stops with a clear error when `DATABASE_URL` is not set.
- README setup is for the database only: Node.js 20.19+, `npx prisma migrate deploy`, `npx prisma db seed`. The demo accounts were removed from the README.
- `/home`, `/my-bookings`, `/notifications`, `/profile`, `/saved`, `/settings` and `/support` moved into the route group `src/app/(member)/(shell)/`. The URLs are the same. The header, sidebar and sign-in check mount once, so moving between these pages no longer rebuilds them or asks `GET /api/auth/me` again.
- The admin layout shows the menu and the page at once from the cached profile. Before, it waited for `GET /api/auth/me`. `src/proxy.ts` still blocks non-admins before the page loads.
- `GET /api/auth/me` runs at most once a minute, shared by every component that needs the session.
- Adventure cards read the saved trips from one shared request. Before, every card made its own request. Saving or removing a trip shows at once and is undone if the server refuses it. A visitor who is not logged in gets a message, with no request.
- Logging out, or any 401 response, clears all cached data in the tab. Logging in or out in another tab updates the open tabs.
- The unread count on the bells uses SWR.
- `/my-bookings` makes one request (`getMyBookingsView`: own bookings, own reviews, the photo and location of each booked trip, the seats of departures with unpaid bookings) in place of the bookings twice, every review and one request per departure. Each tab shows 25 bookings a page. The payment form loads only when needed, and starts downloading when a booking needs payment. The logbook form keeps its own fields, and a posted review shows at once.
- `/profile` reads its counts and recent trips from the same cached `getMyBookingsView`, so it makes no request after `/my-bookings`.
- `/bookings/:id` and `/bookings/:id/payment` share one read, `getBookingView` (booking, trip, departure, emergency hotline). Before, the voucher tried RPC, then REST, then asked for the trip, the departure and the settings one after another. Moving between the voucher and the payment page shows the booking at once.
- `/bookings/:id/prep` makes one request (`getBookingPrep`) in place of five, and saves a signed waiver once, with RPC `submitWaiver`. Before, it saved the waiver again through `POST /api/bookings/:id/waiver`. A signed waiver shows at once on the voucher and `/my-bookings`.
- A submitted receipt shows "Payment under review" at once on `/my-bookings`, the voucher and the payment page. The payment form reads the settings and the departure's seats from the shared cache, and its QR images load lazily.
- `/home` reads trips and departures from the shared cache. Search keeps up with typing, ignores accents and matches every word.
- `/saved` shares the saved list with the adventure cards and shows 12 trips a page. A removed trip leaves at once and comes back if the server refuses. Trip photos use `next/image`.
- Member `/settings`: each card (profile, password, notifications, your data) keeps its own fields, so typing in one does not redraw the others. A notification switch moves at once and goes back if the save fails.
- `/support`: own tickets come from the cache, 25 a page, and a sent inquiry joins the top of the list without a reload. FAQ search ignores accents and matches every word.
- The Privacy Policy and Terms dialog and its text (`LegalDialog`) load only when a link is pointed at, focused or tapped.
- `/admin` makes one request, `getDashboardSummary`, in place of six whole tables (bookings, users, receipts, departures, trips, announcements). Changing a booking status asks for the summary again, not for every table.
- `/admin/reports` asks the server for the figures of one period (`getReportsSummary`). Export CSV asks the server for the file (`exportBookingsCsv`) only when clicked. Changing the period keeps the last figures on screen, dimmed, until the new ones arrive.
- Dashboard and report months and days are Philippine calendar days. Before, they followed the time zone of the admin's device.
- In the CSV export, a trip title that starts with `=`, `+`, `-` or `@` gets a leading `'`, so spreadsheet apps do not run it as a formula.
- `/admin/bookings` loads 25 rows at a time from the server (`listBookings`), with the tab counts and the verified revenue, in place of every booking, receipt and user. The search runs on the server, 300 ms after typing stops; the last rows stay on screen, dimmed, until the new ones arrive. The booking dialog loads its own data (`getBookingDetail`). Approve, reject and cancel reload only the open booking and the current page.
- Receipt images on `/admin/bookings` load only when a booking dialog is open.
- `/admin/users` loads 25 users at a time from the server (`listUsers`), with the count of each role, in place of every user. The search (name or email) runs on the server, 300 ms after typing stops. A role change shows at once. If the server refuses it, the old role comes back and an error message shows.
- `/admin/audit-logs` loads 25 entries at a time from the server (`listAuditLogs`). Every entry can be reached; before, the list stopped at the newest 500. Export CSV asks the server for the matching entries (`exportAuditLogsCsv`, at most 10,000 rows).
- `/notifications` and `/admin/notifications` load 25 notifications at a time (`listNotifications`), with the count of each type and the unread count from the server. Before, the list held the newest 200. Mark as read and mark all as read show at once.
- `markAllNotificationsAsRead()` in `src/frontend/data/rpc.ts` sends no argument. The server always used the session user.
- `/admin/adventures` reads the trip leaders with `getStaffOptions` (id, name and role of admins and coordinators) in place of every user. Search and the category filter run in the browser on a deferred query, and the cards show 12 a page with the shared pager. Opening or closing a trip, deleting it and adding dates change only that trip in the cache, in place of reloading every table. Open or closed shows at once and goes back if the server refuses it.
- The new-trip form (`TripForm`) and the photo fields load only when "Add adventure" is opened. Pointing at or focusing the button starts the download.
- `/admin/adventures/:id` makes one request (`getAdventureAdminView`) in place of the trip, its departures, every booking and every user. A new date status or a removed date also shows on the admin trip list.
- `/admin/adventures/:id/edit` opens at once from the trip page (shared cache). A save shows on the trip page and the admin list without reloading them.
- Trip photos on the admin trip pages use `next/image` (resized, lazy below the fold). The video preview of the media fields loads only its metadata.
- The upcoming dates on the admin trip pages count from today's date in the Philippines. Before, they used the UTC date.
- `/admin/announcements`, `/admin/feedback` and `/admin/support` keep their lists in the browser cache and page them 25 at a time. Search on feedback and support stays fast while typing. A published advisory joins the list without a reload. Deleting an advisory and marking a ticket resolved show at once, and go back with a message when the server refuses.
- `/admin/settings` starts its form from a fresh read each time it opens, and puts the saved settings in the cache. QR previews load lazily.
- `/admin/videos` keeps its list in the browser cache and pages it 12 at a time. Showing, hiding and removing a video change that card at once, without reloading the list. The add form loads only the id and title of each trip (`getAdventureOptions`), and the tiles download a video only when it is played.
- `/admin/coordinators` loads the departures list (shared with `/admin/adventures`) and the joiner list of one departure (`getDepartureManifest`), in place of every booking and every waiver. A check-in shows at once; when it fails, for example offline, it goes back and the page says so. The list shows 25 joiners a page with search; printing lists every joiner.
- `/`, `/adventures` and `/adventures/:id` are rendered on the server and kept as HTML, so the trips are in the first HTML. They are made again at most every 5 minutes, and at once after staff change a trip, a video or a departure. Open trips are made at build time ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)).
- A signed-in user who opens `/` goes to `/home` (an admin to `/admin`) from `src/proxy.ts`, before the page loads. A signed-out visitor of `/admin/*` goes straight to the login panel (`/?auth=login&next=`).
- The login panel and the booking form load only when first needed. Pointing at or focusing a button that opens them starts the download.
- Explore uses the shared search box and pager: 12 cards a page on every screen. The search ignores accents and finds the words in any order.
- The trip page shows the cover photo at once, and the gallery takes over when the page runs. Phones no longer start downloading the video of the wide-screen gallery.
- The landing photos and the card photos use `next/image`, resized for the screen. The hero photo loads first.
- The booking form uses the shared session check in place of the stored profile. It shows the departures from the page at once and asks for them again.
- An unknown trip id answers 404. A closed or deleted trip still shows "Expedition not found" to visitors, and staff can still preview it.
- Links and redirects that pointed at the old `/login` go straight to the login panel (`/?auth=login&next=`), one redirect fewer: the member and admin sign-in checks, the booking pages, the password pages, the footer and the phone tab bar.
- `GET /api/auth/me` removes a session cookie that can never work again (bad or expired signature, account deleted, password changed) when it answers 401, so `/` shows the landing page again in that browser. A check that could not run (database down) keeps the cookie.
- The first row of photos on Explore and `/home` loads first. `/home` asks for photos sized for its 340 px cards.
- The trip page's thumbnail strip (wide screens) loads 96 px copies through `next/image` in place of the full photos. A trip with 7 photos now downloads about 190 KB of images on load.

### Fixed
- KI-01, KI-12, KI-20 and KI-25 (see [known issues](../debugging/known-issues.md)).
- The voucher and prep pages lost the pickup points, gear list and jump-off once a trip was closed for booking, because the public trip read returns no closed trip. The booking reads now return the trip to its traveler even when it is closed.
- `/home` counted upcoming dates from the UTC date, so from midnight to 8 a.m. in the Philippines it still listed the previous day's departures. It now uses the date in the Philippines.
- Adding a trip with dates: when a date failed to save, the form stayed open, and saving again made a second copy of the trip. Now the trip is kept, the dialog closes, and the page names the dates to add again.
- `/admin/settings`: when the settings failed to load, the page showed its loading skeleton forever. Now it shows the error and a Retry button.
- Deleting an announcement or a video, and showing or hiding a video, now show a message when the server refuses. Before, the error was not shown.
- Removing a video deletes its record first and its file second. Before, the file went first, so a failed delete left a video that could not play.
- `/admin/videos`: with a placement filter that has no videos, the page no longer says that no videos were added.
- Quick taps on several rows (read marks, role changes, trip open or closed) no longer undo each other on screen while the first one is still saving.
- Scheduling departures: the save button is disabled while saving, so a double click no longer makes the same dates twice. When some dates fail, the saved ones leave the form, so trying again adds only the rest.
- Receipt images from the private R2 bucket were blocked by the Content Security Policy: they open through a signed link on `*.r2.cloudflarestorage.com`, which `img-src` did not allow. `next.config.js` now allows it.
- Prices and the pager's range label on server-rendered pages use one locale (`en-PH`). Before, a browser set to another language could format them differently from the server and cause a hydration mismatch.
- The booking form compared departure dates with the UTC date, so from midnight to 8:00 in the Philippines it still offered the departures of the day before. The earliest free date could also be today. Both now use the Philippine date.

### Technical Changes
- `optimistic(apply)` in `src/frontend/data/hooks.ts`: one set of options for optimistic writes. It builds on the data on screen, because SWR hands the optimistic function the last committed data first.
- `src/frontend/data/bookingCache.ts` (`useBookingView`, `paymentSent`, `waiverSaved`) and `getMyBookingsView` in `src/backend/data/prisma/myBookings.ts`.
- `setRpc` (write one cached read) and `src/frontend/data/tripCache.ts` (keep the admin trip reads in step after a write).
- `src/frontend/components/admin/tripDraft.ts` holds the trip draft helpers, so pages can save a trip without loading `TripForm`.
- `useUrlSearch` (`src/frontend/hooks/useUrlSearch.ts`) and `canOptimize` (`src/frontend/lib/images.ts`) are shared.
- `CardCover` takes `sizes` and `eager`. `BookingForm` takes `initialDepartures` and keeps its idempotency key in state.
- A failed database read during `next build` gives an empty public page, so the build finishes; at run time the error is thrown and Next.js keeps the last good page.

### Related Decisions
- [ADR-032](../decisions/records/ADR-032-database-only.md), [ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md), [ADR-034](../decisions/records/ADR-034-hybrid-pagination-one-pager.md), [ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)

## [Unreleased] - branch `upgrade-deps` on 2026-12-24

### Technical Changes
- Next.js 16.5.3 and React 19.3.1; `src/middleware.ts` renamed to `src/proxy.ts`.
- Prisma 7.10.1 with the `pg` driver adapter and `prisma.config.ts`; client generated to `src/generated/prisma`.
- ESLint 9 flat config (`eslint.config.mjs`); `next lint` removed.
- `npm audit` reports 0 vulnerabilities.

### Related Decisions
- [ADR-031](../decisions/records/ADR-031-next-16-and-prisma-7.md)

## [Unreleased] - working tree on 2026-12-24 (not committed)

### Changed
- A booking takes seats on its departure only when it is paid for (receipt sent, payment verified, or confirmed by staff). Unpaid bookings no longer hold seats. A rejected receipt gives the seats back ([ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md)).
- Payment is a modal with the booking stepper (Trip details, Payment, Verification) on My bookings and in the booking modal. `/bookings/:id/payment` shows the same form.
- My bookings is a list of rows, one per booking, with Upcoming, Past and Cancelled tabs. Each upcoming row shows its step in the booking stepper and one action. A row opens in place to show the next steps and the trip facts.
- My bookings marks an unpaid booking whose departure no longer has enough seats for it. The row offers "See other dates" in place of "Pay deposit". The payment modal shows a warning in place of the form, and the server refuses the receipt with status 409.
- The trip prep page (`/bookings/:id/prep`) shows the trip's own details, all set in admin: the packing checklist ("Joiners should bring"), the pickup points, the jump-off, the departure's coordinator, and the trail emergency hotline. It no longer shows fixed sample text. Checklist ticks are kept on the device.

### Added
- Jump-off details for each trip (place, time, notes) in the admin trip form and on the admin trip page.
- Publish rule: a trip that is open for booking needs a packing checklist item, a pickup point, and the jump-off point. A draft can leave them empty. The Add adventure and edit forms check it, and the server checks it on create, when a trip is turned on, and when these details change.
- The admin forms group the packing checklist, pickup points, and jump-off in a "Packing & assembly" section. A new trip starts with an empty checklist.
- The "Open for booking" switch in the admin list shows an error when it fails. Before, the error was only logged.
- The trip edit page shows an error when the server saves nothing. Before, it went back to the trip page as if the save worked.

### Technical Changes
- Migration `20261224180000_seats_for_paid_bookings_only` recounts `DepartureBatch.bookedSlots` and status.
- Migration `20261224200000_trip_jump_off` adds `Adventure.jumpOff` (JSONB, default `{}`).
- `src/shared/lib/seats.ts` (`holdsSeats`). `lockBooking` and `changeBooking` in `src/backend/data/prisma/bookings.ts`.

### Related Decisions
- [ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md)

## [Unreleased] - working tree on 2026-12-18 (not committed)

Source: `git status` and the source files. These changes are not committed. See [KI-21](../debugging/known-issues.md#ki-21).

### Added
- Soft delete for adventures: column `Adventure.deletedAt` ([ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md)).
- Private R2 bucket for payment receipts, env var `R2_PRIVATE_BUCKET_NAME`, route `GET /api/media/private`, and `src/backend/services/receipts.ts` ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)).
- Migration `20261218120000_soft_delete_adventures`.
- Skeleton loaders on all data pages (2026-12-19). The base component is `src/frontend/components/ui/Skeleton.tsx`. The page skeletons are in `src/frontend/components/skeletons/` (`MemberSkeletons`, `BookingSkeletons`, `PublicSkeletons`, `AdminSkeletons`). Each skeleton copies the layout of its page. The pages show them in place of the old "Loading…" text and spinners. New `loading.tsx` files show the same skeletons during route changes.
- Developer documentation in `docs/` (this folder).
- PostgreSQL data layer `src/backend/data/prisma/` and server facade `src/backend/data/index.ts`.
- Data mode switch `NEXT_PUBLIC_USE_DATABASE` and other switches in `src/shared/config/features.ts`.
- RPC endpoint `POST /api/rpc` with access rules for each function.
- Signed session cookie (`src/backend/auth/session.ts`) and API access helpers (`src/backend/auth/guards.ts`).
- Auth endpoints: `logout`, `me`, `password`, `forgot-password`, `reset-password`, `send-verification`, `verify-email`.
- Pages `/forgot-password` and `/reset-password`.
- Email sending through Resend (`src/backend/services/email.ts`) and one-time tokens (`src/backend/auth/tokens.ts`).
- Prisma migrations (4 folders) and seed script `prisma/seed.mjs`.
- Table `AuthToken`, column `User.emailVerified`, column `Adventure.images`, QR URL columns in `SystemConfig`, column `Review.bookingId`, indexes on `Booking` and `Notification`.
- Components `AdminTodo`, `AdventureCardMedia`, `AdventureGallery`, `AdventureMediaFields`, `AuthCard`, `BookingForm`, `CardCover`, `CardRow`, `Dialog`, `DragScroll`, `EmailVerifyNotice`, `MobileShell`, `useConfirm`, and `components/admin/*`.
- Helpers `src/shared/lib/revenue.ts`, `src/frontend/lib/friendlyError.ts`, `src/shared/config/uploadLimits.ts`, `src/frontend/hooks/useOnline.ts`.
- Hooks `usePhone`, `useSheetDrag`.
- `PRODUCT.md`.

### Changed
- `src/frontend/data/client.ts` became a facade. The old browser helpers moved to `src/shared/localStore/index.ts`. The remote client is `src/frontend/data/rpc.ts`.
- Middleware now verifies the signed session for `/admin/*`. It no longer reads `bnr-role`.
- Booking now happens in a modal on the adventure page. `/book/:id` redirects.
- `/admin/payments` redirects to `/admin/bookings?tab=review`.
- New bookings in database mode are `pending` and `unpaid`. The server calculates the price and checks seats.
- Most pages and admin pages changed (UI and data calls).
- Tailwind configuration: new palette, `phone` screen, font variables.
- `deleteAdventure` no longer removes the row ([ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md)).
- The joiner limit is the trip's "Seats per departure". Before, the browser used 10 and the server 30 ([ADR-028](../decisions/records/ADR-028-joiner-limit-from-trip-seats.md), which replaced [ADR-025](../decisions/records/ADR-025-admin-configurable-joiner-limit.md) on the same day).
- Receipt submissions (REST and RPC) accept only a private-bucket key or an image data URL ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)).

### Removed
- REST routes: `api/adventures`, `api/adventures/[id]`, `api/announcements`, `api/notifications`, `api/notifications/[id]`, `api/support`, `api/videos`, `api/videos/[id]`, `api/bookings/[id]/checkin`, `api/admin/adventures`, `api/admin/adventures/[id]`, `api/admin/audit-logs`, `api/admin/payments`, `api/admin/payments/[id]`, `api/admin/schedules`, `api/admin/schedules/[id]`, `api/admin/settings`, `api/admin/users/[id]`, `admin/users/[id]/route.ts`.
- Component `BookingModal.tsx`.

### Technical Changes
- Session library changed from `jsonwebtoken` to `jose`. The fallback JWT secret in code is removed.

### Related Decisions
- ADR-002, ADR-003, ADR-007, ADR-009, ADR-011, ADR-012, ADR-014, ADR-015, ADR-016, ADR-017, ADR-018, ADR-019, ADR-021, ADR-022, ADR-023, ADR-024, ADR-025, ADR-026, ADR-027, ADR-028

## [c1bff94] - 2026-12-15

"fix booking payment flow error"

### Fixed
- Booking payment flow. Changed files: `api/bookings/[id]/payment/route.ts`, `book/[id]/page.tsx`, `my-bookings/page.tsx`, `BookingModal.tsx`, `src/frontend/data/client.ts`. The exact defect is **not documented**.

## [2c092f0] - 2026-12-15

"fix booking payment flow"

### Fixed
- Booking payment flow in `src/frontend/data/client.ts`. The exact defect is **not documented**.

## [4045320] - 2026-12-15

"Update booking flow, UI/UX polish, caching, and codebase cleanup"

### Added
- `prisma/schema.prisma` (first appearance).
- `src/backend/db/prisma.ts`, `src/backend/services/r2.ts`, `src/shared/lib/cache.ts`.
- `api/media/presign`, `api/media`, `api/videos`, `api/videos/[id]`.

### Changed
- Booking page and booking modal (large changes).
- My bookings page.

### Removed
- Products feature: `products` pages, `api/products`, `ProductCard`, `lib/products.ts`.
- Pages `history` and `logbook`.
- `Navbar.tsx`, `ui/Badge.tsx`, `lib/adventures.ts`.

### Related Decisions
- ADR-004, ADR-013

## [1a9cab9] - 2026-11-28

"Fix Vercel build: add autoprefixer/postcss, fix static generation in products pages, and optimize routes"

### Fixed
- Build: added `autoprefixer` and PostCSS.
- Static generation in the products pages.

### Changed
- Admin layout and sidebar.

## [e707105] - 2026-11-28

"Initial commit - BNR Adventure Booking Platform"

### Added
- First version: Next.js 14 application with public, member, and admin pages.
- Data in browser `localStorage` (`src/frontend/data/client.ts`).
- Login with `jsonwebtoken` and a readable role cookie.
- 96 files.

### Related Decisions
- ADR-001, ADR-008, ADR-023

Development before this commit: **not documented**.
