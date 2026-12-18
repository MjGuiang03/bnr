# Data flow

## Database mode (`NEXT_PUBLIC_USE_DATABASE=true`)

```mermaid
flowchart LR
  subgraph Browser
    Page --> DBTS[src/frontend/data/client.ts]
    DBTS --> REM[src/frontend/data/rpc.ts]
    Page --> F[fetch REST]
    REM --> CACHE[(localStorage<br/>bnr-current-user<br/>display only)]
  end
  REM -->|POST /api/rpc| RPC[api/rpc/route.ts]
  F -->|/api/bookings, /api/auth, ...| REST[REST routes]
  RPC --> DATA[src/backend/data/index.ts]
  REST --> DATA
  DATA --> PRISMA[src/backend/data/prisma/]
  PRISMA --> PG[(PostgreSQL)]
```

- One source of truth: PostgreSQL.
- The browser keeps only the user profile in `localStorage` (`bnr-current-user`). It is for display. The server never trusts it.
- The cookie `bnr-token` carries the identity on each request.

## Browser-storage mode (`NEXT_PUBLIC_USE_DATABASE=false`)

```mermaid
flowchart LR
  subgraph Browser
    Page --> DBTS[src/frontend/data/client.ts]
    DBTS --> LOCB[src/shared/localStore/index.ts<br/>in the browser]
    LOCB --> LS[(localStorage<br/>bnr-* keys)]
    Page --> F[fetch REST]
  end
  F -->|/api/auth, /api/bookings, ...| REST[REST routes]
  REST --> DATA[src/backend/data/index.ts]
  DATA --> LOCS[src/shared/localStore/index.ts<br/>on the server]
  LOCS --> MEM[(Server memory<br/>globalThis.__bnrMemoryStore)]
```

There are **two copies** of the data:

| Copy | Location | Lifetime | Who writes it |
|---|---|---|---|
| Browser copy | `localStorage` of each browser | Until the user clears the browser | Pages through `src/frontend/data/client.ts` |
| Server copy | `globalThis.__bnrMemoryStore` in the Node.js process | Until the server restarts. Each server instance has its own copy. | REST routes through `src/backend/data/index.ts` |

The two copies start from the same demo data in `src/shared/localStore/index.ts`. After that, they change separately.

### How pages keep the copies close

Some pages write to both copies:

| Page | Browser write | Server write |
|---|---|---|
| `BookingForm.tsx` | `upsertBookingLocal`, `updateDepartureBatch` (seats) | `POST /api/bookings` |
| Payment page | `createPaymentReceipt` (local) | `POST /api/bookings/:id/payment` |
| My bookings (review) | `createReview` (local) | `POST /api/reviews` |

### Effects

- Login and registration use the server copy. A user made by registration exists only in server memory. After a server restart, the user cannot log in.
- The admin pages read the browser copy. An admin in a different browser does not see the data.
- The server's `createBooking` in `db.local.ts` sets `status = 'confirmed'` at once. It does not check seats.

See [KI-01](../debugging/known-issues.md#ki-01).

> **WARNING:** Do not use browser-storage mode for real users. Access control in this mode is in the browser only.

## Data that each page reads

| Page | Data |
|---|---|
| `/` | Adventures (active), landing videos |
| `/home` | Adventures, all departure batches |
| `/adventures/:id` | One adventure, its adventure videos, its batches (in the booking form) |
| `/bookings/:id/payment` | Booking, adventure, system config |
| `/my-bookings` | Own bookings, all reviews |
| `/notifications` | Own and `all` notifications |
| `/admin` | Adventures, bookings, users, announcements, receipts, batches |
| `/admin/reports` | Adventures, bookings, users, batches |

## Data copied between records

When a record is made, some values are copied from other records. See [database relationships](../database/database-relationships.md#copied-denormalized-fields).

## Media data

1. The browser uploads the file to R2.
2. The browser saves the public URL in a record (adventure, video, receipt, settings).
3. Pages show the file from the R2 public URL.

If R2 is not set, receipt and QR images are saved as `data:` URLs inside the record.
