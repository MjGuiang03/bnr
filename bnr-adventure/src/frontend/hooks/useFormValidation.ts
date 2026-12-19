'use client';

// Form validation with the shared rules (src/shared/validation).
// A field's error appears when the person leaves the field (or tries to submit), never while typing.
// Once shown, the message stays until the field is left again, but it disappears as soon as the
// value becomes valid, so a fixed field turns back to normal right away.
//
//   const v = useFormValidation(registerSchema, { name, email });
//   <input {...v.field('email')} />  <FieldError {...v.errorProps('email')} />
//   onSubmit: if (!v.submit()) return;

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { z } from 'zod';
import { fieldErrors, type FieldErrors } from '@/shared/validation';

type Pending = Set<string> | 'all' | null;

export function useFormValidation(schema: z.ZodType, values: unknown) {
  const uid = useId();
  // The message captured for each field when it was last left (or on submit).
  const [captured, setCaptured] = useState<Record<string, string | undefined>>({});
  // Fields waiting to capture their message. Captured after render, so the latest value is checked
  // even when touch() runs in the same event as the change (uploads, list edits).
  const [pending, setPending] = useState<Pending>(null);

  // Set by a failed submit: after the errors render, bring the first one into view.
  const jumpToError = useRef(false);

  const result = schema.safeParse(values);
  const errors: FieldErrors = result.success ? {} : fieldErrors(result.error);

  useEffect(() => {
    if (!pending) return;
    setCaptured((prev) => {
      const next = { ...prev };
      const names = pending === 'all' ? new Set([...Object.keys(prev), ...Object.keys(errors)]) : pending;
      names.forEach((name) => {
        next[name] = errors[name];
      });
      return next;
    });
    setPending(null);
    // `errors` is derived from `values` on every render; capturing only runs when something is pending.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  useEffect(() => {
    if (!jumpToError.current) return;
    jumpToError.current = false;
    // Wait two frames so the captured messages have rendered. The first in page order wins.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const first = document.querySelector<HTMLElement>('[data-field-error], [aria-invalid="true"]');
      if (!first) return;
      const box = first.hasAttribute('data-field-error') ? first.parentElement ?? first : first;
      const control = first.matches('input, select, textarea, button')
        ? first
        : box.querySelector<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])');
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
      control?.focus({ preventScroll: true });
    }));
  });

  // Shown only if captured on leave/submit and still wrong now.
  const shown = (name: string) => (errors[name] ? captured[name] : undefined);
  const errorId = (name: string) => `${uid}-${name.replace(/\W/g, '-')}-error`;
  const touch = useCallback(
    (name: string) =>
      setPending((p) => (p === 'all' ? p : new Set(p ? [...p, name] : [name]))),
    []
  );

  return {
    /** Every current error, shown or not. */
    errors,
    isValid: result.success,
    /** The message to display for a field, or undefined. */
    error: shown,
    /** Spread on the input: checks the field when it is left and wires the error for screen readers. */
    field: (name: string) => ({
      onBlur: () => touch(name),
      'aria-invalid': shown(name) ? (true as const) : undefined,
      'aria-describedby': shown(name) ? errorId(name) : undefined,
    }),
    /** Spread on <FieldError>. */
    errorProps: (name: string) => ({ id: errorId(name), message: shown(name) }),
    /** Check a field now, as if it was just left. */
    touch,
    /** Call on submit: shows every error and returns true when the form is valid. */
    submit: () => {
      setPending('all');
      if (!result.success) jumpToError.current = true;
      return result.success;
    },
    /** Call after a successful submit that clears the form, or when the form is reopened. */
    reset: () => {
      setCaptured({});
      setPending(null);
    },
  };
}
