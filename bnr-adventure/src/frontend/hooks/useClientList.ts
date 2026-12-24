'use client';

// Search, filter, sort and page a list that is already in the browser (ADR-034).
// The query is deferred, so typing stays fast on long lists: React updates the box first and the
// rows when it has time. Each row's search text is built once per data change, not per keystroke.
import { useDeferredValue, useMemo, useState } from 'react';

/** Lower case, accents removed, so "Pulag" finds "pulág". */
export const normalizeText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

interface ClientListOptions<T> {
  /** The search box value. Every word must appear in the row's text. Leave out on a list without search. */
  query?: string;
  /** The text a row is found by. Define it outside the component (or with useCallback). */
  text?: (item: T) => string;
  /** Extra filter (tab, category). Memoize it, or pass undefined. */
  filter?: (item: T) => boolean;
  /** Sort order. Memoize it, or pass undefined. */
  sort?: (a: T, b: T) => number;
  pageSize: number;
  /** Anything else that should send the list back to page 1 when it changes (for example a tab id). */
  resetKey?: unknown;
}

export function useClientList<T>(items: readonly T[] | undefined, opts: ClientListOptions<T>) {
  const { query = '', text, filter, sort, pageSize, resetKey } = opts;
  const deferredQuery = useDeferredValue(query);

  const indexed = useMemo(
    () => (items ?? []).map((item) => ({ item, haystack: text ? normalizeText(text(item)) : '' })),
    // `text` must be stable; rebuilding the index only when the rows change is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items]
  );

  const matches = useMemo(() => {
    const words = normalizeText(deferredQuery).split(/\s+/).filter(Boolean);
    const found = indexed
      .filter(({ item, haystack }) => (!filter || filter(item)) && words.every((w) => haystack.includes(w)))
      .map(({ item }) => item);
    return sort ? found.sort(sort) : found;
  }, [indexed, deferredQuery, filter, sort]);

  // A new search, filter or tab goes back to page 1, without an effect.
  const token = JSON.stringify([deferredQuery, resetKey ?? null]);
  const [state, setState] = useState({ page: 1, token });
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(state.token === token ? state.page : 1, pageCount);
  const rows = useMemo(() => matches.slice((page - 1) * pageSize, page * pageSize), [matches, page, pageSize]);

  return {
    /** The rows of the current page. */
    rows,
    /** Every row that matches, on all pages. */
    matches,
    total: matches.length,
    page,
    pageSize,
    setPage: (next: number) => setState({ page: next, token }),
    /** True while the rows still show the previous query. */
    isStale: deferredQuery !== query,
  };
}
