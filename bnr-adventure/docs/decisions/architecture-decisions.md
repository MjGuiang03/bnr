# Architecture decisions

| ADR | Decision | Status |
|---|---|---|
| [ADR-001](records/ADR-001-nextjs-app-router-monolith.md) | One Next.js App Router application for pages and API | Accepted |
| [ADR-002](records/ADR-002-dual-data-mode.md) | Two data modes (browser storage, PostgreSQL) behind two facades | Superseded by ADR-032 |
| [ADR-003](records/ADR-003-single-rpc-endpoint.md) | One RPC endpoint with an access rule for each function | Accepted |
| [ADR-014](records/ADR-014-feature-switches-in-env.md) | Feature switches in `NEXT_PUBLIC_*` variables | Accepted |
| [ADR-013](records/ADR-013-r2-presigned-direct-upload.md) | Browser uploads directly to R2 with presigned URLs | Accepted |
| [ADR-032](records/ADR-032-database-only.md) | Database only; browser-storage mode removed | Accepted |
| [ADR-033](records/ADR-033-caching-swr-and-next-data-cache.md) | Caching with SWR and the Next.js data cache, no Redis | Accepted |
| [ADR-035](records/ADR-035-server-rendered-public-pages.md) | Server-rendered public pages with cached HTML | Accepted |

## Summary of the current architecture

- Frontend and backend are in one Next.js application.
- The browser reads and writes data through `src/frontend/data/client.ts`, which calls `/api/rpc`. All data is in PostgreSQL.
- Some flows use REST routes: auth, booking creation, payment, waiver, reviews, media, admin users.
- The server checks access in each route. The middleware protects `/admin/*` pages and sends signed-in users from `/` to their start page.
- The public pages (`/`, `/adventures`, `/adventures/:id`) are server components with cached HTML ([ADR-035](records/ADR-035-server-rendered-public-pages.md)).
- Data rules (price, seats, status) are in `src/backend/data/prisma/`.

## Implementation details that are not recorded decisions

These are facts about the code. No decision record explains them.

| Fact | Note |
|---|---|
| Member and admin pages are client components that load data in the browser | Reason not documented. The public pages are server components ([ADR-035](records/ADR-035-server-rendered-public-pages.md)). |
| No global state library | Reason not documented |
| No service or controller layers | The data layer functions do this work |
| REST and RPC both exist for some actions | Probably a result of migration from REST to RPC. Not documented. |

See [system architecture](../overview/system-architecture.md).
