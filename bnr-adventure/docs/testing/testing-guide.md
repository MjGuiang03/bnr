# Testing guide

## Current status

| Test type | Status | Evidence |
|---|---|---|
| Unit tests | **None** | No `*.test.*` or `*.spec.*` files. No test framework in `package.json`. |
| Integration tests | **None** | |
| API tests | **None** | |
| Frontend component tests | **None** | |
| End-to-end tests | **None** | No Playwright or Cypress configuration in the project. |
| Database tests | **None** | |
| Type check | Available | `npx tsc --noEmit` (`strict: true`) |
| Build check | Available | `npm run build` |
| Lint | Not configured | [KI-11](../debugging/known-issues.md#ki-11) |
| Manual tests | Available | [Test cases](test-cases.md) |

Verified on 2026-12-18 by a file search and by reading `package.json`.

## Checks to do before each commit

1. Run `npx tsc --noEmit`. Expected result: no errors.
2. Run `npm run build`. Expected result: build complete.
3. Do the manual test cases for the changed module.

## Manual testing

### Set up a test environment

1. Use a separate PostgreSQL database for tests. Do not use production.
2. Set `NEXT_PUBLIC_USE_DATABASE=true`.
3. Run `npx prisma migrate deploy` and `npx prisma db seed`.
4. Make three test accounts: one `USER`, one `COORDINATOR`, one `ADMIN`. Use `/register` for the user. Use `/admin/users` for the others.
5. Use two browsers (or one normal and one private window) to test two users at the same time.

### Test the two data modes

Test changes to data functions in both modes:

1. Database mode: the main test.
2. Browser-storage mode: make sure that the page still opens and the flow completes.

### Test on a phone width

Many pages have a different layout at 768 px or less (`phone` screen). Test at 390 px width and at desktop width.

## Test the API by hand

Use the browser developer tools or `curl`. The session cookie is required.

Example with `curl` (the cookie value is a placeholder):

```bash
curl -i -X POST http://localhost:3000/api/rpc \
  -H "Content-Type: application/json" \
  -H "Cookie: bnr-token=<token from your browser>" \
  -d '{"fn":"getAllBookings","args":[]}'
```

Expected result for a `USER` session: `403` with `Staff access required.`

## Suggested future automated tests

These tests do not exist. They are recommendations.

| Priority | Test | Target |
|---|---|---|
| 1 | `createBooking` price and seat rules, sold out, closed batch | `src/backend/data/prisma/` |
| 1 | `updateBookingStatus` frees seats on cancel | `src/backend/data/prisma/` |
| 1 | RPC access matrix: each function with no session, `USER`, `COORDINATOR`, `ADMIN` | `src/app/api/rpc/route.ts` |
| 1 | `requireOwnBooking`: owner, other user, staff | `src/backend/auth/guards.ts` |
| 2 | `updatePaymentReceiptStatus` verified and rejected effects | `src/backend/data/prisma/` |
| 2 | `issueToken` and `consumeToken`: one-time, expiry, replacement | `src/backend/auth/tokens.ts` |
| 2 | Revenue functions | `src/shared/lib/revenue.ts` (pure functions, easy to test) |
| 2 | `uploadSizeError`, `friendlyError` | Pure functions |
| 3 | End-to-end: register, book, pay, admin verify | Browser test tool |

Suggested tools (not installed): Vitest for unit tests, Playwright for end-to-end tests. This is a recommendation, not a decision.
