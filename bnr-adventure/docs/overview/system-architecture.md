# System architecture

## Summary

BNR Adventure is one Next.js 14 application. It uses the App Router.
The same application gives the web pages and the API endpoints.
Pages are React client components. They get data from the API through `fetch`.
API route handlers run on the server. They read the session cookie and call the data layer.
The data layer stores data in PostgreSQL (database mode) or in memory and `localStorage` (browser-storage mode).
Cloudflare R2 stores uploaded videos and images. Resend sends email.

## Overall architecture

```mermaid
flowchart LR
  subgraph Browser
    P[React pages<br/>src/app/**/page.tsx]
    C[Components<br/>src/components]
    DB[src/frontend/data/client.ts<br/>data facade]
    LS[(localStorage)]
  end

  subgraph "Next.js server"
    MW[middleware.ts<br/>/admin guard]
    RPC[POST /api/rpc]
    REST[REST routes<br/>/api/auth, /api/bookings,<br/>/api/reviews, /api/media,<br/>/api/admin/users]
    DATA[src/backend/data/index.ts<br/>server facade]
    PR[src/backend/data/prisma/]
    LOC[src/shared/localStore/index.ts<br/>server memory]
  end

  PG[(PostgreSQL)]
  R2[(Cloudflare R2)]
  RS[Resend email API]

  P --> C
  P --> DB
  C --> DB
  DB -- database mode --> RPC
  DB -- browser-storage mode --> LS
  P -- fetch --> REST
  MW -.-> P
  RPC --> DATA
  REST --> DATA
  DATA -- database mode --> PR --> PG
  DATA -- browser-storage mode --> LOC
  REST -- presigned URL --> R2
  P -- PUT file --> R2
  REST --> RS
```

## Data modes

The environment variable `NEXT_PUBLIC_USE_DATABASE` selects the data mode. See `src/shared/config/features.ts`.
The value is read at build time, because the name starts with `NEXT_PUBLIC_`.

| Item | Browser-storage mode (`false`) | Database mode (`true`) |
|---|---|---|
| Browser data facade (`src/frontend/data/client.ts`) | Calls `src/shared/localStore/index.ts` directly in the browser | Calls `src/frontend/data/rpc.ts`, which sends each call to `POST /api/rpc` |
| Server data facade (`src/backend/data/index.ts`) | Calls `src/shared/localStore/index.ts` on the server (memory only) | Calls `src/backend/data/prisma/` (PostgreSQL) |
| Data location | Browser `localStorage`, plus a separate copy in server memory | PostgreSQL |
| Data persistence | Server copy is lost when the server restarts | Permanent |
| Access control | Browser code does the checks. Not secure. | Server checks each call with the session cookie |
| Intended use | Local testing (comment in `src/shared/config/features.ts`) | Real users |

> **WARNING:** In browser-storage mode, the browser data and the server data are two different copies. They can be different. See [known issue KI-01](../debugging/known-issues.md#ki-01).

The two facades export the same function names. This lets pages and API routes work in the two modes without changes.

## Frontend architecture

| Item | Description | Location |
|---|---|---|
| Routing | Next.js App Router. Each folder in `src/app` is a URL path. | `src/app/` |
| Rendering | Most pages start with `'use client'`. They get data in `useEffect`. | `src/app/**/page.tsx` |
| Application shell | `MobileShell` wraps all pages. It gives an app-style layout on phones (width 768 px or less). | `src/frontend/components/layout/MobileShell.tsx` |
| Member layout | Member pages use `AppHeader` and `AppSidebar`. | `src/frontend/components/` |
| Admin layout | `/admin/*` pages use a separate layout with a side menu. | `src/app/admin/layout.tsx` |
| Session in the browser | The user profile is cached in `localStorage` key `bnr-current-user`. It is for display only. | `src/frontend/data/rpc.ts` |
| Session check | `useAppAuth` shows the cached profile, then calls `GET /api/auth/me`. | `src/frontend/hooks/useAppAuth.ts` |
| Styles | Tailwind CSS with a custom color palette and a `phone` screen size. | `tailwind.config.ts`, `src/app/globals.css` |
| Fonts | Schibsted Grotesk (display) and Figtree (body) through `next/font/google`. | `src/app/layout.tsx` |
| Icons | `lucide-react` | Many components |
| State management | React `useState` and `useEffect` only. No global state library. | |

## Backend architecture

The backend is the set of Next.js route handlers in `src/app/api/`.

| Layer | Responsibility | Files |
|---|---|---|
| Middleware | Blocks `/admin/*` pages for users who are not `ADMIN`. | `src/middleware.ts` |
| Route handlers | Read the request, check the session, validate input, call the data layer. | `src/app/api/**/route.ts` |
| Access helpers | `requireUser`, `requireAdmin`, `requireOwnBooking`, `deny`. | `src/backend/auth/guards.ts` |
| Session | Sign and read the JWT session cookie. | `src/backend/auth/session.ts` |
| Data facade | Select the data implementation for the data mode. | `src/backend/data/index.ts` |
| Data implementation | Database queries and business rules (price, capacity, status changes). | `src/backend/data/prisma/`, `src/shared/localStore/index.ts` |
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
- The middleware reads the cookie for `/admin/*` pages. It sends other users to `/login` or `/home`.
- Each API handler reads the cookie again. The server never takes the user ID or the role from the request body.
- The role in the JWT does not change until the user logs in again. See [security decisions](../decisions/security-decisions.md).

```mermaid
sequenceDiagram
  participant U as User
  participant L as /login page
  participant API as POST /api/auth/login
  participant D as src/backend/data/index.ts
  participant MW as middleware.ts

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
    MW-->>U: Redirect /login?next=/admin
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
| PostgreSQL | Main database in database mode. Comments name Supabase, Neon, or AWS RDS. | `prisma/schema.prisma`, `src/backend/db/prisma.ts` | Only in database mode |
| Cloudflare R2 | Storage for videos, adventure photos, QR images, and payment receipts. Uses the S3 API. | `src/backend/services/r2.ts` | No. Without R2, uploads of receipts and QR images are stored as data URLs. |
| Resend | Sends password reset and verification emails through its HTTP API. | `src/backend/services/email.ts` | No. Without it, the server writes the email to the console. |
| Unsplash, Pexels | Sample images and video URLs in seed and demo data. | `prisma/seed.mjs`, `src/shared/localStore/index.ts` | No |
| Google Fonts | Font files, downloaded at build time by `next/font`. | `src/app/layout.tsx` | Yes, at build time |

## Data flow between components

See [data flow](../workflows/data-flow.md) for the detailed flows for each data mode.

## Caching

| Cache | Where | Use |
|---|---|---|
| `Cache-Control: no-store` | Most API responses with private data | Stops the browser and CDN from caching private data. |
| `Cache-Control: public, s-maxage=60, stale-while-revalidate=120` | `GET /api/reviews` (through `cacheHeaders` in `src/shared/lib/cache.ts`) | CDN cache for public reviews. |
| Same header in `next.config.js` | `/api/adventures`, `/api/videos` | These routes do not exist now. See [KI-06](../debugging/known-issues.md#ki-06). |
| In-memory TTL cache | `src/shared/lib/cache.ts`, used by `src/shared/localStore/index.ts` | Only browser-storage mode. Not used in database mode. |

## Related documents

- [Technology stack](technology-stack.md)
- [Project structure](../development/project-structure.md)
- [Architecture decisions](../decisions/architecture-decisions.md)
