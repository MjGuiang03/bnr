/** A same-site path to go to after signing in, or null. Blocks "//evil.com" and full URLs. */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  return value;
}
