'use client';

// SWR hooks for the RPC reads in src/frontend/data/rpc.ts (ADR-033).
//
//   const { data, error, isLoading } = useRpc('getAllAdventures', [true]);
//
// The cache key is [name, ...args], so two components asking for the same read share one request,
// and a page opened again shows its last data at once while it refreshes.
import useSWR, { mutate, type SWRConfiguration, type SWRResponse } from 'swr';
import * as api from '@/frontend/data/rpc';

type Api = typeof api;
/** RPC wrappers that read data: their name starts with get or list and they return a promise. */
export type ReadName = {
  [K in keyof Api]: K extends `get${string}` | `list${string}`
    ? Api[K] extends (...args: any[]) => Promise<any>
      ? K
      : never
    : never;
}[keyof Api];

type Args<N extends ReadName> = Parameters<Api[N]>;
type Result<N extends ReadName> = Awaited<ReturnType<Api[N]>>;

export const rpcKey = <N extends ReadName>(name: N, ...args: Args<N>) => [name, ...args] as const;

/** Reads `name(...args)` through the cache. Pass null as the name to wait (for example for a user id). */
export function useRpc<N extends ReadName>(
  name: N | null,
  args: Args<N>,
  config?: SWRConfiguration<Result<N>>
): SWRResponse<Result<N>> {
  return useSWR<Result<N>>(
    name ? [name, ...args] : null,
    ([fn, ...rest]: [N, ...unknown[]]) => (api[fn] as (...a: unknown[]) => Promise<Result<N>>)(...rest),
    config
  );
}

const sameRead = (name: ReadName) => (key: unknown) => Array.isArray(key) && key[0] === name;

/** Fetches every cached copy of a read again (all argument lists), for example after a write. */
export function refreshRpc(...names: ReadName[]) {
  return Promise.all(names.map((name) => mutate(sameRead(name))));
}

/**
 * Writes one cached read (these exact arguments) without a request, for example the trip a save
 * returned, so the next page that shows it is up to date at once. A function gets the cached value
 * (undefined when nothing is cached) and returns the new one.
 */
export function setRpc<N extends ReadName>(
  name: N,
  args: Args<N>,
  data: Result<N> | ((current: Result<N> | undefined) => Result<N> | undefined)
) {
  return mutate<Result<N>>([name, ...args], data, { revalidate: false });
}

/**
 * Changes every cached copy of a read in place, without a request. For writes that return the
 * changed row: the page updates at once and the next refresh confirms it.
 */
export function updateRpc<N extends ReadName>(name: N, update: (current: Result<N>) => Result<N>) {
  return mutate<Result<N>>(sameRead(name), (current) => (current === undefined ? current : update(current)), {
    revalidate: false,
  });
}
