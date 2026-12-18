# ADR-007: Signed JWT session in an httpOnly cookie, with `jose`

- Date: Unknown. Present in the working tree on 2026-12-18. Not in commit `c1bff94`.
- Status: Accepted. Supersedes [ADR-023](ADR-023-readable-role-cookie-superseded.md).
- Category: Security

## Context
The committed version (`c1bff94`) used `jsonwebtoken` in `src/backend/auth/password.ts`, a hard-coded fallback secret, and a readable `bnr-role` cookie that the middleware trusted. See ADR-023.

## Options Considered
- `jsonwebtoken` (used before).
- `jose` (selected).
Other options: not documented.

## Decision
- `src/backend/auth/session.ts` signs a JWT with HS256 and `JWT_SECRET` through `jose`.
- The JWT holds `id`, `email`, `name`, `role`. It expires after 7 days.
- Cookie `bnr-token`: `httpOnly`, `sameSite: lax`, `secure` in production.
- `JWT_SECRET` must have 32+ characters. No fallback secret.
- The old `bnr-role` cookie is cleared and is not trusted.

## Rationale
Partly documented. Code comment in `src/backend/auth/session.ts`: "Uses `jose` so it works in API routes and in middleware (edge)." Comment on `bnr-role`: "Legacy, readable role cookie: no longer trusted anywhere, cleared on login." The reason to remove the fallback secret is not documented; the inferred reason is security.

## Advantages
- Works in the Edge runtime of the middleware.
- JavaScript cannot read the token (`httpOnly`).
- The role cannot be changed by the user, because the JWT is signed.

## Disadvantages and Trade-offs
- No server-side session store. A role change or logout on another device does not end the JWT (KI-14).
- `jsonwebtoken` stays in `package.json` but is not used (KI-09).

## Consequences
- All access checks use `readSession`.
- Changing `JWT_SECRET` logs out all users.

## Related Components
- `src/backend/auth/session.ts`, `src/middleware.ts`, `src/backend/auth/guards.ts`, `src/app/api/rpc/route.ts`

## References
- `git show c1bff94:bnr-adventure/src/lib/auth.ts`, `git show c1bff94:bnr-adventure/src/middleware.ts`
