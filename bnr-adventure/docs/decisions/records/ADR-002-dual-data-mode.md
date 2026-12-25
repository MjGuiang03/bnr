# ADR-002: Two data modes selected by `NEXT_PUBLIC_USE_DATABASE`

- Date: Unknown. Present in the working tree on 2026-12-18. Not in commit `c1bff94`.
- Status: Superseded by [ADR-032](ADR-032-database-only.md) on 2026-12-24. Browser-storage mode was removed.
- Category: Architecture

## Context
The application first stored all data in browser `localStorage` (code comment in `src/shared/localStore/index.ts`: "Browser-storage data layer (old mode)"). A PostgreSQL database was added later.

## Options Considered
Not documented.

## Decision
Keep both data layers. A feature switch selects one at build time:
- `false`: `src/shared/localStore/index.ts` (browser storage, plus server memory).
- `true`: `src/frontend/data/rpc.ts` in the browser (calls `/api/rpc`) and `src/backend/data/prisma/` on the server.

The facades `src/frontend/data/client.ts` (browser) and `src/backend/data/index.ts` (server) export the same function names.

## Rationale
Partly documented. Code comment in `src/shared/config/features.ts`: "false → browser storage, like before (easy local testing)", "true → Neon Postgres + server-checked access (use for real users)". The reason to keep the old mode after the database was added is "easy local testing". Other reasons are not documented.

## Advantages
- The UI can run with no database.
- Pages did not need rewrites when the database was added.

## Disadvantages and Trade-offs
- Each data function has two implementations that can differ. Example: `createBooking` in browser-storage mode sets `confirmed` and does not check seats.
- Browser-storage mode has two data copies that differ (KI-01).
- Browser-storage mode has no real access control.

## Consequences
- A change to a data function must change 6 files. See [development workflow](../../development/development-workflow.md#data-functions).

## Related Components
- `src/shared/config/features.ts`, `src/frontend/data/client.ts`, `src/backend/data/index.ts`, `src/shared/localStore/index.ts`, `src/frontend/data/rpc.ts`, `src/backend/data/prisma/`

## References
- [Data flow](../../workflows/data-flow.md), [KI-01](../../debugging/known-issues.md#ki-01)
