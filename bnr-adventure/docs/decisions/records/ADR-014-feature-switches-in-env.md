# ADR-014: Feature switches in `NEXT_PUBLIC_*` environment variables

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Architecture

## Context
Some features need extra setup (database, email) or are optional (admin to-do list).

## Options Considered
Not documented.

## Decision
`src/shared/config/features.ts` reads `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`. The database switch `NEXT_PUBLIC_USE_DATABASE` was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)). `NEXT_PUBLIC_ENABLE_ADMIN_TODO` was removed on 2026-12-25 with the unused `AdminTodo` component; the dashboard has its own "Needs attention" list.

## Rationale
Partly documented. `.env.example`: "Off while testing. Turn on when ready." The reason for `NEXT_PUBLIC_` (browser-visible) names is not documented. Inference: pages need the values to show or hide UI.

## Advantages
- Features can be turned on without code changes.

## Disadvantages and Trade-offs
- Values are fixed at build time. A change needs a new build.

## Consequences
- After a change, restart the development server or build again.

## Related Components
- `src/shared/config/features.ts`, `.env.example`

## References
- [Environment setup](../../development/environment-setup.md#feature-switches)
