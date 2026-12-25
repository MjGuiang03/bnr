# ADR-033: Caching with SWR and the Next.js data cache, no Redis

- Date: 2026-12-24
- Status: Accepted
- Category: Architecture

## Context
Almost every page is a client component that loads its data from `/api/rpc` after it starts, with no cache: each visit and each action loaded whole tables again. Every visitor read the same trips, videos, departures and settings from the database. The developer asked whether SWR is enough or Redis is needed, and whether Redis is paid.

## Options Considered
1. Redis (for example Upstash) as a shared server cache.
2. The Next.js data cache on the server (`unstable_cache` with tags), and SWR in the browser.
3. No cache.

## Decision
Option 2.

- **Server:** `src/backend/data/cached.ts` wraps the public reads in `unstable_cache` with the tags `adventures`, `videos`, `departures` and `config`. The RPC handlers use them for visitors and travelers. Staff read the database directly, so admin pages always show the latest rows.
- **Invalidation:** each write handler calls `invalidate(tag)`, which runs `revalidateTag(tag, { expire: 0 })`, so the next read waits for fresh data. Seat changes (receipt sent, payment reviewed, status change, departure edits) drop `departures`; trip edits drop `adventures`; video edits drop `videos`; the settings save drops `config`.
- **Browser:** SWR keeps each read in memory, shows it at once on the next visit, and refreshes it in the background. Writes update the cached rows instead of reloading whole pages. The cache is cleared on logout and on a 401 response.
- `cacheComponents` (`use cache`) stays off. It changes how every page renders and is not needed for this.

## Rationale
The developer chose this on 2026-12-24 while preparing for production. At this size, the Next.js data cache does the work of Redis: on Vercel it is shared by all server instances and supports tag invalidation, at no extra cost or service. Redis has free tiers (Upstash), but it adds a service, secrets and a network hop for no gain here. SWR is small and needs no server.

## Advantages
- Public trip data costs one database query per change, not one per visitor.
- Pages show cached data at once when the user comes back.
- No new service or bill.

## Disadvantages and Trade-offs
- A write that skips the handlers (for example an edit in Prisma Studio) is not seen by visitors until the next write to the same tag, or a deployment.
- `unstable_cache` is marked for replacement by `use cache` in Next.js 16. Moving later means switching on `cacheComponents`.

## Consequences
- A new write handler that changes trips, videos, departures, seats or settings must call `invalidate` with the matching tag.
- Revisit Redis only if the site needs data shared between instances that the data cache cannot hold (for example rate limits at very high traffic).

## Related Components
- `src/backend/data/cached.ts`, `src/app/api/rpc/route.ts`, `src/app/api/bookings/[id]/route.ts`, `src/app/api/bookings/[id]/payment/route.ts`

## References
- Next.js docs in `node_modules/next/dist/docs/`: `unstable_cache.md`, `revalidateTag.md`
