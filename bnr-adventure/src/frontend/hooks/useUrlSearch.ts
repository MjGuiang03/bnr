'use client';

import { useSyncExternalStore } from 'react';

const noSubscribe = () => () => {};

/**
 * The page's query string (window.location.search), or null in the server render. Reads the URL
 * without useSearchParams, which needs a Suspense boundary on a statically prerendered page.
 * It does not follow later URL changes: pages use it for links that open something once,
 * such as ?booking=<id> or ?addDates=<id>.
 */
export const useUrlSearch = () => useSyncExternalStore(noSubscribe, () => window.location.search, () => null);
