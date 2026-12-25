# ADR-032: Database only; browser-storage mode removed

- Date: 2026-12-24
- Status: Accepted
- Category: Architecture
- Supersedes: [ADR-002](ADR-002-dual-data-mode.md)

## Context
The site is being prepared for production. Browser-storage mode (`NEXT_PUBLIC_USE_DATABASE=false`) kept a second copy of every data function in `src/shared/localStore/` (about 1,300 lines, plus demo data). That code shipped to every visitor. If the variable was missing in a Vercel environment, the site fell back to this mode, where access checks run in the browser and the login route accepted the demo accounts' plain-text passwords ([KI-20](../../debugging/known-issues.md#ki-20)). The two data copies could also differ ([KI-01](../../debugging/known-issues.md#ki-01)).

## Options Considered
1. Keep both modes.
2. Keep browser-storage mode for local development only.
3. Remove it. Use PostgreSQL everywhere, and develop against a Neon branch filled by `npx prisma db seed`.

## Decision
Option 3.

- Deleted `src/shared/localStore/index.ts`, `src/shared/localStore/demoSeed.ts` and `src/shared/lib/cache.ts` (used only by browser-storage mode).
- `src/frontend/data/client.ts` re-exports `src/frontend/data/rpc.ts`. `src/backend/data/index.ts` re-exports `src/backend/data/prisma/`.
- Removed `USE_DATABASE` from `src/shared/config/features.ts` and every branch that read it, including `initializeSampleData` and `upsertBookingLocal`.
- The login route signs in only with a bcrypt hash. A password stored as plain text never signs in.
- Rate-limit counters are always in the `RateLimit` table. The in-memory store is gone.
- `src/backend/db/prisma.ts` stops with a clear error when `DATABASE_URL` is not set (not during `next build`).

## Rationale
The developer chose this on 2026-12-24 while preparing for production. One data implementation is simpler to change and test, every visitor downloads less JavaScript, and the plain-text login path is gone.

## Advantages
- A data change touches `src/backend/data/prisma/<domain>.ts`, the browser wrapper in `rpc.ts` and the RPC handler. Before, it touched 6 files.
- Less JavaScript in every page.
- Closes KI-01, KI-12 and KI-20.

## Disadvantages and Trade-offs
- Local development needs a database: a free Neon branch or a local PostgreSQL server.
- The UI no longer runs with no database at all.

## Consequences
- `DATABASE_URL` and `DIRECT_URL` are required in every environment. `NEXT_PUBLIC_USE_DATABASE` is no longer read; remove it from the Vercel project.
- An account whose password was stored as plain text can no longer sign in and must reset its password. The seed, registration and admin-created accounts always store a hash.
- New developers run `npx prisma migrate deploy` and `npx prisma db seed` before `npm run dev`.

## Related Components
- `src/shared/config/features.ts`, `src/frontend/data/client.ts`, `src/backend/data/index.ts`, `src/backend/db/prisma.ts`, `src/app/api/auth/login/route.ts`, `src/backend/http/rateLimit.ts`

## References
- [Installation guide](../../development/installation-guide.md), [Data flow](../../workflows/data-flow.md)
