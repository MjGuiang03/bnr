# Development history

This history comes from git (5 commits) and from the working tree on 2026-12-18. Information from before the first commit is not available.

## Timeline

```mermaid
timeline
  title BNR Adventure development
  2026-11-28 : Initial commit (localStorage app, products feature)
             : Vercel build fix
  2026-12-15 : Prisma schema, R2 storage, caching
             : Products, history, logbook removed
             : Booking payment flow fixes
  2026-12-16 : Migrations - init, indexes and QR, email tokens
  2026-12-17 : Migration - adventure gallery
  2026-12-18 : Working tree - RPC endpoint, signed sessions, dual data mode, docs
```

The 2026-12-16 and 2026-12-17 dates come from the migration folder names. Those folders are not committed.

## Phases

### Phase 1: Browser-only application (2026-11-28)

- All data in `localStorage`, through one large `src/frontend/data/client.ts` (1133 lines).
- A "products" feature existed. It was removed on 2026-12-15. Its purpose is **not documented**.
- Access control used a readable `bnr-role` cookie and client checks (ADR-023).

### Phase 2: Database and media preparation (2026-12-15)

- Prisma schema and client added.
- Cloudflare R2 upload added.
- In-memory cache added.
- Booking flow and payment flow reworked.

### Phase 3: Server-side data and security (working tree, 2026-12-16 to 2026-12-18)

- Two data modes: the old browser mode stays for local tests (ADR-002).
- RPC endpoint replaced most REST routes (ADR-003).
- Signed session cookie replaced the readable role cookie (ADR-007).
- Server-side price and seat checks (ADR-009).
- Email auth (password reset, verification) behind a switch.
- Mobile app shell and UI changes.
- An "impeccable" design audit of the admin pages on 2026-12-18 (`.impeccable/audit/`).

## Contributors

Git author: `mjmjmj3` (all commits). Code comments and `skills-lock.json` show that AI coding assistants were used. The extent is **not documented**.

## Gaps in the history

- No pull requests, issues, or design documents are in the repository.
- The reasons for most changes are not recorded. See [decisions](../decisions/README.md).
- The working tree has many changes that are not committed.
