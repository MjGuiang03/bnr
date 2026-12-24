# Security decisions

| ADR | Decision | Status |
|---|---|---|
| [ADR-007](records/ADR-007-jwt-session-cookie-with-jose.md) | Signed JWT in an httpOnly cookie, 7 days | Accepted |
| [ADR-023](records/ADR-023-readable-role-cookie-superseded.md) | Readable role cookie for the admin guard | Superseded by ADR-007 |
| [ADR-008](records/ADR-008-bcrypt-password-hashing.md) | bcrypt, cost 10 | Accepted |
| [ADR-016](records/ADR-016-hashed-one-time-email-tokens.md) | Hashed one-time tokens, same answer for every email | Accepted |
| [ADR-022](records/ADR-022-registration-creates-traveler-only.md) | Registration makes `USER` only | Accepted |
| [ADR-003](records/ADR-003-single-rpc-endpoint.md) | Access rule for each RPC function, identity from cookie | Accepted |
| [ADR-009](records/ADR-009-server-computed-price-and-capacity.md) | Server ignores browser price and user ID | Accepted |
| [ADR-019](records/ADR-019-friendly-error-messages.md) | No internal error text to users | Accepted |
| [ADR-026](records/ADR-026-private-bucket-for-payment-receipts.md) | Payment receipts in a private bucket, signed 60-second links | Accepted |

## Current security controls

| Control | Where |
|---|---|
| `/admin/*` pages need `ADMIN` | `src/proxy.ts` |
| Server-rendered public pages send no driver details to the browser | `publicTrip()` in `src/backend/data/publicPages.ts` |
| Each API route checks the session | `src/backend/auth/guards.ts`, `src/app/api/rpc/route.ts` |
| Owner-or-staff rule for bookings | `requireOwnBooking`, `ownBooking` |
| Input field filter (allow lists) | `pick()` in `src/backend/data/prisma/` |
| Password hashes never returned | `publicUser()` |
| Upload type, size, and folder checks | `src/app/api/media/presign/route.ts` |
| `Cache-Control: no-store` on private data | Routes |

## Known security gaps

See [known issues](../debugging/known-issues.md): KI-07, KI-14, KI-19, KI-20, KI-22. None has a decision record. They are open problems, not accepted decisions.
