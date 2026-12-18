# ADR-003: One RPC endpoint with an access rule for each function

- Date: Unknown. Present in the working tree on 2026-12-18. Not in commit `c1bff94`. Many REST routes were deleted in the same working tree.
- Status: Accepted
- Category: Architecture / Security

## Context
Pages called many data functions by name (the old `localStorage` helpers). In database mode, these calls must run on the server with access checks.

## Options Considered
Not documented. The previous state had separate REST routes (for example `/api/adventures`, `/api/admin/payments`, `/api/notifications`). They are deleted in the working tree.

## Decision
Add `POST /api/rpc` with body `{ fn, args }`. A fixed `handlers` table lists each allowed function with its access helper. The session comes from the httpOnly cookie, never from the body.

## Rationale
Partly documented. Code comment in `src/app/api/rpc/route.ts`: "One endpoint for the browser-side helpers in src/frontend/data/client.ts. Every function is listed with who may call it; the session comes from the httpOnly cookie, never from the request body." Comment in `src/frontend/data/rpc.ts`: function names match the old helpers. The inferred reason is that pages could keep the same function calls. This is an inference.

## Advantages
- All access rules are in one file.
- Unknown function names are refused (`hasOwnProperty` check).
- Pages keep the same function names in the two data modes.

## Disadvantages and Trade-offs
- Some functions exist in both REST and RPC with different validation (KI-07).
- HTTP caching by URL is not possible for RPC reads.
- Positional `args` arrays are easy to get wrong.

## Consequences
- A new handler without an access helper is public.

## Related Components
- `src/app/api/rpc/route.ts`, `src/frontend/data/rpc.ts`, [RPC reference](../../api/rpc-reference.md)

## References
- `git status` on 2026-12-18 (deleted REST routes, untracked `src/app/api/rpc/`)
