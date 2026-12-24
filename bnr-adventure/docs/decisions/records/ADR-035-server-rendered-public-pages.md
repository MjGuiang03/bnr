# ADR-035: Server-rendered public pages

- Date: 2026-12-25
- Status: Accepted
- Category: Architecture

## Context
The landing page (`/`), Explore (`/adventures`) and the trip page (`/adventures/:id`) were client components. Each one loaded its trips through `/api/rpc` after its JavaScript started. The first HTML had no trips, so a visit waited for the scripts and then for a request, and search engines and link previews saw no trip titles, descriptions or photos. The landing page read the cached profile (`bnr-current-user`) in the browser and sent signed-in users away only after it had shown. `/login`, `/register` and `/book/:id` were pages whose only work was a redirect.

The developer asked how to make every page faster and chose to server-render the public pages (2026-12-24).

## Options Considered
1. Keep the client pages, with the SWR cache of [ADR-033](ADR-033-caching-swr-and-next-data-cache.md).
2. Render on the server for every request.
3. Render on the server and keep the HTML (incremental static regeneration, ISR): `revalidate = 300`, and the cache tags of ADR-033.

## Decision
Option 3.

- **Pages.** `/`, `/adventures` and `/adventures/[id]` are server components with `export const revalidate = 300`. They read through `src/backend/data/publicPages.ts`, which uses the shared cache (`src/backend/data/cached.ts`) and gives visitors what the public RPC reads give them: open trips only, without `drivers`. A write that calls `invalidate` (ADR-033) also makes every page that used the tag again.
- **Small client parts.** Only the interactive parts run in the browser:
  - the login panel and the buttons that open it (`src/app/(public)/LandingAuth.tsx`);
  - the search, filters and pager of Explore (`src/app/(public)/adventures/ExploreTrips.tsx`, with `useClientList` and `Pagination`, [ADR-034](ADR-034-hybrid-pagination-one-pager.md));
  - the booking dialog and its buttons (`src/app/(public)/adventures/[id]/TripBooking.tsx`) and the photo gallery (`TripGallery.tsx`).
- **Code on first use.** The login panel (`AuthModal`) and the booking form (`BookingForm`) load with `next/dynamic`. Pointing at or focusing a button that opens them starts the download.
- **Trip pages.** `generateStaticParams` returns the open trips, so they are made at build time. A trip added later is made on its first visit. `generateMetadata` gives each trip its title, a description and its cover photo for link previews. An unknown id answers 404. A closed or deleted trip renders `TripFallback`, which asks the RPC with the viewer's session: staff still preview it, and other users see "Expedition not found".
- **Signed-in users on `/`.** `src/proxy.ts` sends them to `/home` (admins to `/admin`) before the page loads. It does not when the URL has `?auth=`: pages send users there when the server says their session has ended, and the proxy checks only that the cookie is signed. The landing page still checks the cached profile once, for the Back button, which shows the browser's copy of the page without asking the server.
- **Old URLs.** `/login`, `/register` and `/book/:id` are redirects in `next.config.js` (307), with the query passed through. The proxy sends signed-out visitors of `/admin/*` straight to `/?auth=login&next=<path>`.
- **Build without the database.** A failed read during `next build` gives an empty page, which fills in when the page is made again. At run time the error is thrown, and Next.js keeps serving the last good page.

## Rationale
The developer chose server rendering on 2026-12-24 while preparing for production, after asking which option is better for performance.

Inference: the public pages are the same for every visitor, so the server can make each page once and keep it. A trip change costs one render, not one database read for each visitor. The data is in the first HTML, so the page shows without waiting for scripts or a request. The 5-minute `revalidate` keeps date-based content current (the bookable departures count from today in the Philippines) when nothing else changes. Rendering on every request (option 2) would give the same HTML at a higher cost.

## Advantages
- The trips are in the first HTML: a faster first view, and search engines and link previews get titles, descriptions and photos.
- Less JavaScript on the public pages. The static markup is not sent as components, and the login panel and booking form load only when needed.
- Signed-in users go to their start page without seeing the landing page first.
- No function runs for `/login`, `/register` and `/book/:id`.

## Disadvantages and Trade-offs
- A page can show data from its last regeneration. Seat counts in the HTML can be old, so the booking form asks for the departures again when it opens.
- A page that is the same for everyone shows nothing for one user. The landing page has no "Member home" button for signed-in users; the proxy redirects them instead.
- `?category=` on Explore and `?book=1` on the trip page apply just after the page loads, not in the HTML. Reading the query on the server would make the page render on every request.
- The trip gallery picks its layout by screen width, so it renders in the browser. The server sends the cover photo in its place.
- The proxy trusts a signed cookie. A revoked session that still has its cookie goes to `/home`, where the session check signs it out.

## Consequences
- A new public page that is the same for every visitor follows this pattern: a server component that reads through `publicPages.ts`, a `revalidate` value, and small client components.
- Data passed from a server component to a client component is sent to the browser. Remove private fields first (`publicTrip()` removes `drivers`).
- A write that changes public data must call `invalidate` with its tag, as ADR-033 already requires. This now also refreshes the pages.

## Related Components
- `src/app/(public)/page.tsx`, `src/app/(public)/LandingAuth.tsx`, `src/app/(public)/adventures/page.tsx`, `src/app/(public)/adventures/ExploreTrips.tsx`, `src/app/(public)/adventures/[id]/` (`page.tsx`, `TripDetails.tsx`, `TripBooking.tsx`, `TripGallery.tsx`, `TripFallback.tsx`)
- `src/backend/data/publicPages.ts`, `src/backend/data/cached.ts`, `src/proxy.ts`, `next.config.js`
- `src/frontend/components/auth/AuthModal.tsx`, `src/frontend/components/bookings/BookingForm.tsx`, `src/frontend/components/adventures/CardCover.tsx`

## References
- [ADR-017](ADR-017-booking-modal-and-merged-admin-pages.md), [ADR-033](ADR-033-caching-swr-and-next-data-cache.md), [ADR-034](ADR-034-hybrid-pagination-one-pager.md)
- Next.js docs in `node_modules/next/dist/docs/`: `app/guides/incremental-static-regeneration.md`, `app/api-reference/functions/generate-static-params.md`, `app/api-reference/functions/generate-metadata.md`, `app/api-reference/config/next-config-js/redirects.md`, `app/guides/lazy-loading.md`
