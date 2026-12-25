// Turns a thrown error into a message safe to show people. Raw error text (stack traces,
// database or server messages) is never shown: it confuses admins and can leak internals.
// The real error should still be logged with console.error where it is caught.

export const OFFLINE_MESSAGE = 'You’re offline. Check your connection and try again.';

/** A read that gave up because the connection is too slow (RpcError status 408, see rpc.ts). */
export const SLOW_MESSAGE = 'This is taking too long. Check your connection and try again.';

export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** fetch() rejects with a TypeError when the network is down or the server can't be reached. */
const isNetworkFailure = (err: unknown) =>
  err instanceof TypeError && /fetch|network|load failed/i.test(err.message);

/**
 * Like friendlyError, but keeps a rule message the server wrote on purpose (HTTP 400 from /api/rpc,
 * e.g. "This trip has 3 bookings..."). The RPC endpoint never forwards database errors as 400 text.
 */
export function ruleOrFriendlyError(err: unknown, fallback: string): string {
  const e = err as { status?: unknown; message?: unknown } | null;
  if (e?.status === 400 && typeof e.message === 'string' && e.message) return e.message;
  return friendlyError(err, fallback);
}

export function friendlyError(err: unknown, fallback: string): string {
  if (isOffline() || isNetworkFailure(err)) return OFFLINE_MESSAGE;
  const status = (err as { status?: unknown } | null)?.status;
  if (status === 408) return SLOW_MESSAGE;
  if (status === 401 || status === 403) return 'Your session has ended. Sign in again to continue.';
  if (status === 409) return 'That clashes with existing data. Check the details and try again.';
  return fallback;
}
