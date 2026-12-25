# System architecture

## Summary

BNR Adventure is one Next.js 16 application. It uses the App Router.
The same application gives the web pages and the API endpoints.
Pages are React client components. They get data from the API through `fetch`.
API route handlers run on the server. They read the session cookie and call the data layer.
The data layer stores all data in PostgreSQL.
Cloudflare R2 stores uploaded videos and images. Resend sends email.

## Overall architecture

```mermaid
flowchart LR
  subgraph Browser
    P[React pages<br/>src/app/**/page.tsx]
    C[Components<br/>src/components]
    DB[src/frontend/data/client.ts<br/>data facade]
  end

  subgraph "Next.js server"
    MW[proxy.ts<br/>/admin guard,<br/>signed-in users off /]
    RPC[POST /api/rpc]
    REST[REST routes<br/>/api/auth, /api/bookings,<br/>/api/reviews, /api/media,<br/>/api/admin/users]
    DATA[src/backend/data/index.ts<br/>server facade]
    PR[src/backend/data/prisma/]
  end

  PG[(PostgreSQL)]
  R2[(Cloudflare R2)]
  RS[Resend email API]

  P --> C
  P --> DB
  C --> DB
  DB --> RPC
  P -- fetch --> REST
  MW -.-> P
  RPC --> DATA
  REST --> DATA
  DATA --> PR --> PG
  REST -- presigned URL --> R2
  P -- PUT file --> R2
  REST --> RS
```

## Data layer

All data is in PostgreSQL ([ADR-032](../decisions/records/ADR-032-database-only.md)). Browser-storage mode was removed on 2026-12-24.

| Item | Description |
|---|---|
| Browser data facade (`src/frontend/data/client.ts`) | Re-exports `src/frontend/data/rpc.ts`, which sends each call to `POST /api/rpc` |
| Server data facade (`src/backend/data/index.ts`) | Re-exports `src/backend/data/prisma/` (PostgreSQL) |
| Access control | The server checks each call with the session cookie |

## Frontend architecture

| Item | Description | Location |
|---|---|---|
| Routing | Next.js App Router. Each folder in `src/app` is a URL path. | `src/app/` |
| Rendering | The public pages (`/`, `/adventures`, `/adventures/:id`) are server components. Their HTML is kept and made again at most every 5 minutes, or after a change ([ADR-035](../decisions/records/ADR-035-server-rendered-public-pages.md)). The other pages start with `'use client'` and load their data in the browser. The session, the unread count and the saved trips are read through SWR. | `src/app/**/page.tsx` |
| Application shell | `MobileShell` wraps all pages. It gives an app-style layout on phones (width 768 px or less). | `src/frontend/components/layout/MobileShell.tsx` |
| Member layout | One layout mounts `AppHeader`, `AppSidebar` and the sign-in check for the seven member pages in the `(shell)` route group. | `src/app/(member)/(shell)/layout.tsx` |
| Admin layout | `/admin/*` pages use a separate layout with a side menu. It renders at once from the cached profile. | `src/app/admin/layout.tsx` |
| Session in the browser | The user profile is cached in `localStorage` key `bnr-current-user`. It is for display only. | `src/frontend/data/rpc.ts` |
| Session check | `useSession` shows the cached profile, then confirms it with `GET /api/auth/me` (SWR, shared by all components, at most once a minute). | `src/frontend/hooks/useSession.ts` |
| Styles | Tailwind CSS with a custom color palette and a `phone` screen size. | `tailwind.config.ts`, `src/app/globals.css` |
| Fonts | Schibsted Grotesk (display) and Figtree (body) through `next/font/google`. | `src/app/layout.tsx` |
| Icons | `lucide-react` | Many components |
| State management | React state. SWR keeps server data in memory for the open tab and clears it on logout or a 401 response. No other global state library. | `src/frontend/data/swr.tsx`, `src/frontend/data/hooks.ts` |
| Pagination | One pager design for every list. 25 rows or 12 cards a page. | `src/frontend/components/ui/Pagination.tsx`, `src/shared/config/pagination.ts` |

## Backend architecture

The backend is the set of Next.js route handlers in `src/app/api/`.

| Layer | Responsibility | Files |
|---|---|---|
| Middleware | Blocks `/admin/*` pages for users who are not `ADMIN`. Sends signed-in users from `/` to their start page. | `src/proxy.ts` |
| Route handlers | Read the request, check the session, validate input, call the data layer. | `src/app/api/**/route.ts` |
| Access helpers | `requireUser`, `requireAdmin`, `requireOwnBooking`, `deny`. | `src/backend/auth/guards.ts` |
| Session | Sign and read the JWT session cookie. | `src/backend/auth/session.ts` |
| Data facade | One import path for API routes. Re-exports the Prisma implementation. | `src/backend/data/index.ts` |
| Data implementation | Database queries and business rules (price, capacity, status changes). | `src/backend/data/prisma/` |
| Integrations | R2 storage, email, one-time tokens. | `src/backend/services/r2.ts`, `src/backend/services/email.ts`, `src/backend/auth/tokens.ts` |

The project has no controllers, services, or models in separate folders. The data functions in `src/backend/data/prisma/` do the work of services.

## API communication

The browser uses two styles of API call:

1. **RPC.** `src/frontend/data/rpc.ts` sends `POST /api/rpc` with the body `{ "fn": "<function name>", "args": [...] }`. The server answers `{ "result": ... }` or `{ "error": "..." }`. See [RPC reference](../api/rpc-reference.md).
2. **REST.** Pages call some endpoints directly with `fetch`. Examples: login, registration, booking creation, payment submission, waiver, uploads. See [API reference](../api/api-reference.md).

```mermaid
sequenceDiagram
  participant Page as React page
  participant Facade as src/frontend/data/rpc.ts
  participant RPC as /api/rpc
  participant Data as src/backend/data/index.ts
  participant PG as PostgreSQL

  Page->>Facade: getBookingsByUser(userId)
  Facade->>RPC: POST {fn:"getBookingsByUser", args:[userId]}<br/>cookie bnr-token
  RPC->>RPC: readSession(), selfOrStaff()
  RPC->>Data: getBookingsByUser(userId)
  Data->>PG: SELECT ... WHERE userId
  PG-->>Data: rows
  Data-->>RPC: Booking[]
  RPC-->>Facade: {result: Booking[]}
  Facade-->>Page: Booking[]
```

## Authentication and authorization architecture

- The server signs a JWT (HS256) with `JWT_SECRET`. It puts the JWT in the httpOnly cookie `bnr-token` for 7 days.
- The JWT holds `id`, `email`, `name`, and `role`.
- The middleware reads the cookie for `/admin/*` pages. It sends visitors to the login panel (`/?auth=login&next=<path>`) and other users to `/home`. On `/`, it sends signed-in users to `/home` or `/admin`.
- Each API handler reads the cookie again. The server never takes the user ID or the role from the request body.
- The role in the JWT does not change until the user logs in again. See [security decisions](../decisions/security-decisions.md).

```mermaid
sequenceDiagram
  participant U as User
  participant L as Login panel (/?auth=login)
  participant API as POST /api/auth/login
  participant D as src/backend/data/index.ts
  participant MW as proxy.ts

  U->>L: Email and password
  L->>API: POST {email, password}
  API->>D: getUserForLogin(email)
  D-->>API: user with password hash
  API->>API: bcrypt compare
  API-->>L: {user} + Set-Cookie bnr-token (httpOnly, 7 days)
  L->>L: Cache profile in localStorage
  U->>MW: GET /admin
  MW->>MW: readSession() verifies JWT
  alt role is ADMIN
    MW-->>U: Admin page
  else no session
    MW-->>U: Redirect /?auth=login&next=/admin
  else other role
    MW-->>U: Redirect /home
  end
```

Full details: [Authentication module](../modules/authentication.md).

### Permission levels

| Level | Check function | Who |
|---|---|---|
| Public | none | Everybody |
| User | `requireUser`, `needUser` | Any logged-in user |
| Owner or staff | `requireOwnBooking`, `ownBooking`, `selfOrStaff` | The owner of the record, or `ADMIN`, or `COORDINATOR` |
| Staff | `needStaff`, `isStaff` | `ADMIN` or `COORDINATOR` |
| Admin | `requireAdmin`, `needAdmin`, `isAdmin` | `ADMIN` only |

## External services

| Service | Purpose | Code | Required |
|---|---|---|---|
| PostgreSQL | Main database. Hosted on Neon ([ADR-027](../decisions/records/ADR-027-hosting-vercel-and-neon.md)). | `prisma/schema.prisma`, `src/backend/db/prisma.ts` | Yes |
| Cloudflare R2 | Storage for videos, adventure photos, QR images, and payment receipts. Uses the S3 API. | `src/backend/services/r2.ts` | No. Without R2, uploads of receipts and QR images are stored as data URLs. |
| Resend | Sends password reset and verification emails through its HTTP API. | `src/backend/services/email.ts` | No. Without it, the server writes the email to the console. |
| Unsplash, Pexels | Sample images and video URLs in seed data. | `prisma/seed.mjs` | No |
| Google Fonts | Font files, downloaded at build time by `next/font`. | `src/app/layout.tsx` | Yes, at build time |

## Data flow between components

See [data flow](../workflows/data-flow.md) for the detailed flow.

## Caching

| Cache | Where | Use |
|---|---|---|
| `Cache-Control: no-store` | Most API responses with private data | Stops the browser and CDN from caching private data. |
| Next.js data cache (`unstable_cache`) | `src/backend/data/cached.ts` | Public trips, videos, departures and settings. Tags `adventures`, `videos`, `departures`, `config` are dropped by the write handlers. Staff reads skip it. [ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md) |
| `Cache-Control: private, max-age=3600` | `GET /api/media/receipt` (inline receipt images) | A receipt image never changes, so the browser keeps it for an hour. |
| Same header in `next.config.js` | `/api/adventures`, `/api/videos` | These routes do not exist now. See [KI-06](../debugging/known-issues.md#ki-06). |

## Related documents

- [Technology stack](technology-stack.md)
- [Project structure](../development/project-structure.md)
- [Architecture decisions](../decisions/architecture-decisions.md)
