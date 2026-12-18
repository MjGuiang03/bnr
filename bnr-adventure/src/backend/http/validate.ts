// Server-side validation for API routes and the RPC endpoint, using the shared rules.
import { NextResponse } from 'next/server';
import type { z } from 'zod';
import { check } from '@/shared/validation';

/** Thrown by `arg` in RPC handlers; the RPC endpoint answers 400 with its message. */
export class InvalidInput extends Error {
  constructor(message: string, public fields: Record<string, string> = {}) {
    super(message);
    this.name = 'InvalidInput';
  }
}

/** For REST routes: the parsed body, or a 400 response with the first message and every field's message. */
export function parseBody<S extends z.ZodType>(schema: S, body: unknown): { data: z.output<S> } | { response: NextResponse } {
  const r = check(schema, body);
  if (r.ok) return { data: r.data };
  return { response: NextResponse.json({ error: r.error, fields: r.fields }, { status: 400 }) };
}

/** For RPC handlers: the parsed argument, or throws InvalidInput. */
export function arg<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const r = check(schema, value);
  if (r.ok) return r.data;
  throw new InvalidInput(r.error, r.fields);
}
