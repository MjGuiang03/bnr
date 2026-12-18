# ADR-001: One Next.js App Router application for frontend and backend

- Date: Unknown. Next.js is in the first commit `e707105` (2026-11-28).
- Status: Accepted
- Category: Architecture / Technology

## Context
The platform needs public pages, member pages, admin pages, and an API.

## Options Considered
Not documented.

## Decision
Use one Next.js 14 application with the App Router. Pages are in `src/app/**/page.tsx`. API endpoints are route handlers in `src/app/api/**/route.ts`. No separate backend service exists.

## Rationale
Original reasoning not documented. `PRODUCT.md` lists "Next.js 14 + TypeScript + Tailwind" as a constraint, but does not give the reason.

## Advantages
- One codebase, one build, one deployment.
- Shared TypeScript types between pages and API (`src/shared/types/index.ts`).

## Disadvantages and Trade-offs
- Most pages are client components (`'use client'`) that load data in `useEffect`. The application does not use server components for data. The reason is not documented.
- Backend logic and UI share one deploy unit.

## Consequences
- Route handlers must check access themselves. The middleware covers only `/admin/*` pages.

## Related Components
- `src/app/`, `next.config.js`, `src/middleware.ts`

## References
- `package.json`, `PRODUCT.md`
