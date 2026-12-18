// A random id for one form submission. The server stores it, so the same submit sent twice
// (double click, network retry) returns the first result instead of creating a duplicate.
export function newIdempotencyKey(): string {
  // randomUUID needs a secure context (HTTPS or localhost); fall back on plain-HTTP LAN testing.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
