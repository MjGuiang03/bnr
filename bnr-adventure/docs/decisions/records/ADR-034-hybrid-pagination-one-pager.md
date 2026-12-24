# ADR-034: Hybrid pagination with one shared pager

- Date: 2026-12-24
- Status: Accepted
- Category: Feature

## Context
Only the Explore page (`/adventures`) had a pager, and on phones it switched to infinite scroll. Every other list showed all its rows. The admin bookings, users and audit log pages loaded whole tables (the audit log stopped at 500 rows), and the lists of trips, videos, announcements, feedback, support tickets and notifications grew without a limit. The developer asked which kind of pagination is better for performance, and asked for the same pagination design on every page.

## Options Considered
1. Server paging for every list.
2. Browser paging for every list: load all rows once, show one page.
3. Hybrid: server paging for the lists that grow with every booking or action, browser paging for the others.
4. Infinite scroll.

## Decision
Option 3, with one pager component.

- **Server paging** (the server returns one page and the total count): admin bookings and payments, users, audit logs, and notifications.
- **Browser paging** (the list is loaded once and cached; the browser shows one page): every other list, for example trips, videos, announcements, feedback, support tickets, the joiner list, Explore, My bookings and Saved.
- **One pager.** `src/frontend/components/ui/Pagination.tsx` is the only pager. It keeps the look of the old Explore pager:
  - round buttons, the current page in `bg-forest text-white`, and a "Showing 26–50 of 312" label;
  - the first page, the current page with one page on each side, and the last page, with "…" for the gaps;
  - on phones (768 px or less), a compact "‹ Page 2 of 13 ›" with 44 px buttons.
- **Behavior.** The pager is hidden when everything fits on one page. Changing the page moves scroll and focus to the top of the list. Changing a filter or the search goes back to page 1.
- **Page sizes** are in `src/shared/config/pagination.ts`: 25 rows for tables and lists, 12 cards for card grids (full rows at 2, 3 and 4 columns).
- Explore on phones uses the same pager instead of infinite scroll.

## Rationale
The developer chose hybrid pagination on 2026-12-24, after asking which option performs better, and asked for one pagination design on every page.

Inference: the lists that grow without a limit must not send every row to the browser. A server page keeps each response the same size, whatever the size of the table. The other lists are small and change rarely, so it is cheaper to load them once and keep them in the SWR cache ([ADR-033](ADR-033-caching-swr-and-next-data-cache.md)): paging, search and filters then make no request. Infinite scroll was dropped to keep one design, and because a page number gives the user a stable place to come back to.

## Advantages
- The size of a big list's response and its render time do not grow with the data.
- One component: the same look, keyboard behavior and screen reader labels on every page.
- Browser-paged lists page, search and filter without a network request.

## Disadvantages and Trade-offs
- Each server-paged list needs its own RPC (`listBookings`, `listUsers`, `listAuditLogs`, `listNotifications`) and server-side search.
- A browser-paged list still loads all its rows once. A list that grows large must move to server paging.
- Offset paging can show a row twice, or skip one, when rows are added between two page loads. This is acceptable for these lists.

## Consequences
- A new list uses `Pagination` and the sizes in `src/shared/config/pagination.ts`. It does not add its own pager.
- A list that can grow without a limit uses server paging.

## Related Components
- `src/frontend/components/ui/Pagination.tsx`, `src/shared/config/pagination.ts`, `src/frontend/hooks/useClientList.ts`, `src/frontend/hooks/useDebouncedValue.ts`, `src/frontend/components/ui/SearchInput.tsx`

## References
- [ADR-033](ADR-033-caching-swr-and-next-data-cache.md)
