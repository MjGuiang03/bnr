# Error responses

## Format

All API errors use this JSON body:

```json
{ "error": "A message that is safe to show to the user." }
```

The message is in plain English. Pages show it to the user directly in most forms.

## Status codes

| Status | Meaning in this project | Examples |
|---|---|---|
| 200 | Success | Read, update |
| 201 | Record made | Booking, receipt, waiver, review, user |
| 307 | Redirect | `GET /api/auth/verify-email` |
| 400 | Input is not valid. Also all RPC business errors. | Missing fields, short password, `Unknown status.` |
| 401 | No session, or bad login | `Log in to continue.`, `Email or password is incorrect.` |
| 403 | Session has no permission | `Not allowed.`, `Administrator access required.`, `Staff access required.` |
| 404 | Record not found, or feature off | `Booking not found.`, `Password reset is not turned on yet.`, `Unknown action.` |
| 409 | Conflict with data | Email exists, booking already paid, no seats (REST booking) |
| 413 | File too large | `/api/media/presign` |
| 500 | Server error | `We couldn’t ... Try again.` |
| 502 | Email service failed | `/api/auth/send-verification` |
| 503 | Storage not configured | R2 variables missing |

## Rules for error messages

These rules come from code comments in `src/frontend/lib/friendlyError.ts`, `src/app/api/rpc/route.ts`, and `src/app/api/bookings/route.ts`.

1. Do not show stack traces, database messages, or server internals to the user.
2. Write the real error to the server log with `console.error`.
3. Messages that `src/backend/data/prisma/` throws on purpose (for example "sold out") are safe to show.
4. To tell the two kinds apart, the code checks if `error.name` starts with `Prisma`. A Prisma error gets a general message.

Exception: `/api/media/presign` and `DELETE /api/media` return `error.message` on a 500 error. See [KI-22](../debugging/known-issues.md#ki-22).

## Error handling in the browser

| Layer | Behavior |
|---|---|
| `rpc()` in `src/frontend/data/rpc.ts` | Throws `RpcError(message, status)`. On 401, clears the cached profile. A read (`get…`, `list…`) that takes longer than 20 s (`READ_TIMEOUT_MS`) throws `RpcError` with status 408 and the slow-connection message. Writes have no time limit. |
| `friendlyError(err, fallback)` | Offline or network failure: offline message. 408: `This is taking too long. Check your connection and try again.` 401 or 403: `Your session has ended. Sign in again to continue.` 409: conflict message. Other: `fallback`. |
| `LoadError` component | Shows a retry state for a page that could not load. |
| `src/app/error.tsx` | Next.js error boundary for page errors. |
| `src/app/not-found.tsx` | 404 page. |

## Common messages

| Message | Status | Source |
|---|---|---|
| `Log in to continue.` | 401 | `apiGuard.ts`, RPC |
| `Administrator access required.` | 403 | `apiGuard.ts`, RPC, `api/media` |
| `Staff access required.` | 403 | RPC |
| `Not allowed.` | 403 | `apiGuard.ts`, RPC, routes |
| `Booking not found.` | 404 (REST), 403 (RPC) | `apiGuard.ts`, RPC |
| `Unknown action.` | 404 | RPC |
| `Something went wrong. Try again.` | 400 | RPC (Prisma error) |
| `This departure is sold out.` | 409 (REST) / 400 (RPC) | `createBooking` |
| `JWT_SECRET is missing or shorter than 32 characters...` | Server log only | `session.ts`. Login and registration then return 500 with a general message. `readSession` catches the error and returns `null`, so all users look logged out. |
