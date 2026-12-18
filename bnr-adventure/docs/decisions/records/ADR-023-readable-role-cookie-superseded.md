# ADR-023: Readable `bnr-role` cookie for the admin guard

- Date: Unknown. Present in commits `e707105` (2026-11-28) to `c1bff94` (2026-12-15).
- Status: Superseded by [ADR-007](ADR-007-jwt-session-cookie-with-jose.md)
- Category: Security

## Context
The admin pages and admin API needed a role check.

## Options Considered
Not documented.

## Decision (historical)
- `src/middleware.ts` read a readable cookie `bnr-role` and blocked `/admin` and `/api/admin` only when the cookie existed and was not `ADMIN`.
- With no cookie, the middleware let the request through. A comment said that the client `AdminLayout` would enforce access.
- `src/backend/auth/password.ts` used `jsonwebtoken` with a fallback secret in code.

## Rationale
Partly documented. The old middleware comment: "In development / local testing where session might be in localStorage, allow initial load if no cookie is set yet, client AdminLayout will enforce."

## Advantages
- Worked with the `localStorage` session of that time.

## Disadvantages and Trade-offs
- The user could set or remove the cookie. The guard was not secure.

## Consequences
- Replaced in the working tree by the signed session (ADR-007). The `bnr-role` cookie is now cleared at login and logout.

## Related Components
- `src/middleware.ts` (old version), `src/backend/auth/session.ts` (new version)

## References
- `git show c1bff94:bnr-adventure/src/middleware.ts`
