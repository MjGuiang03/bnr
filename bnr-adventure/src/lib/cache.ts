// Lightweight TTL in-memory cache with prefix invalidation and HTTP Cache-Control helpers

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __bnrMemoryCache?: Map<string, CacheEntry<unknown>>;
};

const cacheStore: Map<string, CacheEntry<unknown>> =
  globalForCache.__bnrMemoryCache ?? new Map<string, CacheEntry<unknown>>();

if (!globalForCache.__bnrMemoryCache) {
  globalForCache.__bnrMemoryCache = cacheStore;
}

export const CACHE_TTL = {
  SHORT: 15_000,   // 15 seconds (e.g. departure batches / live slot counts)
  MEDIUM: 60_000,  // 1 minute (e.g. adventures, videos, reviews)
  LONG: 300_000,   // 5 minutes (e.g. system config)
} as const;

export function getCached<T>(key: string): T | null {
  const entry = cacheStore.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }

  return entry.value as T;
}

export function setCached<T>(key: string, value: T, ttlMs: number = CACHE_TTL.MEDIUM): void {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

export function invalidateCache(key: string): void {
  cacheStore.delete(key);
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of Array.from(cacheStore.keys())) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }
}

export async function withCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const hit = getCached<T>(key);
  if (hit !== null) {
    return hit;
  }

  const data = await fetcher();
  setCached(key, data, ttlMs);
  return data;
}

export function cacheHeaders(
  sMaxAgeSeconds: number = 60,
  staleWhileRevalidateSeconds: number = 120,
  visibility: 'public' | 'private' = 'public'
): HeadersInit {
  if (visibility === 'private') {
    return {
      'Cache-Control': `private, max-age=${sMaxAgeSeconds}, stale-while-revalidate=${staleWhileRevalidateSeconds}`,
    };
  }
  return {
    'Cache-Control': `public, s-maxage=${sMaxAgeSeconds}, stale-while-revalidate=${staleWhileRevalidateSeconds}`,
  };
}
