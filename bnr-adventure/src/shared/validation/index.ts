// Shared validation: rules in fields.ts, per-form rule sets in schemas.ts, helpers here.
import type { z } from 'zod';

export * from './fields';
export * from './schemas';

/** Field path ("email", "participantNames.1") → first message for that field. */
export type FieldErrors = Record<string, string>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.map(String).join('.') : '_form';
    if (!(key in out)) out[key] = issue.message;
    // Also file array item errors under the array, so a form can show one message for the list.
    const top = issue.path.length > 1 ? String(issue.path[0]) : '';
    if (top && !(top in out)) out[top] = issue.message;
  }
  return out;
}

export type CheckResult<T> = { ok: true; data: T } | { ok: false; error: string; fields: FieldErrors };

/** Validates input. On failure gives the first message (for a banner) and every field's message. */
export function check<S extends z.ZodType>(schema: S, input: unknown): CheckResult<z.output<S>> {
  const r = schema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const fields = fieldErrors(r.error);
  return { ok: false, error: r.error.issues[0]?.message || 'Check the form and try again.', fields };
}
