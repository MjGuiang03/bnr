# Debugging guide

## Frontend debugging

### Browser developer tools

| Tool | Use |
|---|---|
| Console | Page errors. React warnings. |
| Network | API calls, status codes, and JSON bodies. Filter by `api`. |
| Application → Cookies | Look for `bnr-token`. It is `HttpOnly`, so JavaScript cannot read it. |
| Application → Local Storage | `bnr-current-user` (profile cache, display only). `bnr-packing-<bookingId>` (packing checklist ticks). |

### Read an RPC call

1. Open the Network tab. Select a `rpc` request.
2. In **Payload**, read `fn` and `args`.
3. In **Response**, read `result` or `error`.
4. Find the handler with the same name in `src/app/api/rpc/route.ts`. Read its access helper.

### Common frontend problems

| Symptom | Probable cause | Action |
|---|---|---|
| User looks logged in, then the login panel opens (`/?auth=login`) | Cached profile exists, but `GET /api/auth/me` returns 401 | Log in again. Examine the cookie and `JWT_SECRET`. A cookie that can never work again was removed by that 401; one kept after a database error works again once the database answers. |
| Page shows old profile data | `bnr-current-user` is old | Log out and log in. Or remove the key. |
| A list shows old rows for a moment | SWR shows the cached result first, then refreshes it | Expected. A full page reload clears the cache. |
| A page shows "You're offline" | `navigator.onLine` is false, or `fetch` failed with a `TypeError` | Examine the network. See `src/frontend/lib/friendlyError.ts`. |
| A page shows "This is taking too long" | An RPC read took more than 20 s (`READ_TIMEOUT_MS` in `src/frontend/data/rpc.ts`) | Examine the connection, then the server and database response times. |
| The "You're offline" page (`offline.html`) shows while online | The server could not be reached at all; the service worker shows it only when the page request fails | Examine the server. In the browser, DevTools > Application > Service workers shows `sw.js`. |
| Hover styles do not show on a touch device | Expected. `hoverOnlyWhenSupported` is on. | None |
| Layout is different below 768 px | Expected. `phone` screen and `MobileShell`. | Test at both widths. |

### Component errors

- `src/app/error.tsx` catches errors in pages. Read the console for the real error.
- Most pages get data in `useEffect`. Put a breakpoint in the `.then` or `catch` of the data call.

### State problems

- The application uses only React local state. No global store.
- The profile cache sends a `storage` event when it changes (`setCurrentUser`). Components that listen to it update.

## Backend debugging

### Server logs

Run `npm run dev` and read the terminal. The routes write errors with `console.error`:

| Log prefix | Route |
|---|---|
| `Login error:` | `/api/auth/login` |
| `Registration error:` | `/api/auth/register` |
| `Create booking error:` | `/api/bookings` POST |
| `Get bookings error:` | `/api/bookings` GET |
| `Submit receipt error:` | `/api/bookings/:id/payment` |
| `Waiver error:` | `/api/bookings/:id/waiver` |
| `Review error:` | `/api/reviews` |
| `R2 presign error:`, `R2 delete error:` | `/api/media/*` |
| `rpc <fn> failed:` | `/api/rpc` |
| `Forgot password error:`, `Send verification error:`, `Verification email failed:` | Email auth routes |
| `[email not configured]` | `src/backend/services/email.ts` (email printed instead of sent) |

In development, Prisma writes `warn` and `error` messages.

### Authentication failures

1. Look for `bnr-token` in the browser cookies.
2. Make sure that `JWT_SECRET` has 32 or more characters, and is the same value that signed the cookie.
3. Make sure that the JWT is not older than 7 days.
4. For `/admin`, make sure that the role in the JWT is `ADMIN`. A role change needs a new login. See [KI-14](known-issues.md#ki-14).

To read the JWT payload (not the signature), copy the cookie value from the developer tools and decode the middle part with base64url. Do not paste a production token into an external website.

### Request validation

Each route validates its own input. Read the route file. The error message in the response matches a string in the file. Search for the message text to find the line.

### Access denied (403)

| Message | Check |
|---|---|
| `Not allowed.` | The booking or user belongs to another user, and the session is not staff |
| `Staff access required.` | Role is `USER` |
| `Administrator access required.` | Role is not `ADMIN` |
| `Booking not found.` (RPC, 403) | The booking ID does not exist |

## Database debugging

### Connection errors

1. Make sure that `DATABASE_URL` has no placeholder text (`USER:PASSWORD@HOST`).
2. Run `npx prisma migrate status`. It connects with `DIRECT_URL` and shows the state.
3. Run `npx prisma studio` to see the data.

### Query errors

- Prisma errors have names that start with `Prisma` (for example `PrismaClientKnownRequestError`). The API hides them from the user. Read the server log.
- Error code `P2002`: unique constraint (for example duplicate email).
- Error code `P2025`: record not found for `update` or `delete`.

### Relationship problems

- Foreign keys exist only for the relations in [database relationships](../database/database-relationships.md). Columns such as `coordinatorId` can point to nothing.

### Data consistency checks

Use these SQL queries in a read-only session. They do not change data.

Seat counter against real joiners:

```sql
SELECT b.id, b."bookedSlots",
       COALESCE(SUM(k."participantCount") FILTER (WHERE k.status <> 'cancelled'), 0) AS real_joiners
FROM "DepartureBatch" b
LEFT JOIN "Booking" k ON k."batchId" = b.id
GROUP BY b.id
HAVING b."bookedSlots" <> COALESCE(SUM(k."participantCount") FILTER (WHERE k.status <> 'cancelled'), 0);
```

Verified receipts on bookings that are not confirmed:

```sql
SELECT r.id, r."bookingId", k.status, k."paymentStatus"
FROM "PaymentReceipt" r JOIN "Booking" k ON k.id = r."bookingId"
WHERE r.status = 'verified' AND (k.status <> 'confirmed' OR k."paymentStatus" <> 'verified');
```

Duplicate reviews saved before [KI-25](known-issues.md#ki-25) was fixed:

```sql
SELECT "bookingId", "userId", COUNT(*) FROM "Review"
WHERE "bookingId" IS NOT NULL GROUP BY 1, 2 HAVING COUNT(*) > 1;
```

### Migration problems

See [troubleshooting](troubleshooting.md#migration-fails).

## R2 debugging

1. Make sure that the 5 `R2_*` variables have values.
2. A 503 from `/api/media/presign` means that `isR2Configured()` is `false`. For folder `receipts`, it means that `isR2PrivateConfigured()` is `false`.
3. If the presign works and the `PUT` to R2 fails in the browser, examine the bucket CORS rules. The rule must allow `PUT` from the site origin with header `Content-Type`.
4. A `403` from R2 on `PUT` can mean that the file size is different from the signed `size`.
