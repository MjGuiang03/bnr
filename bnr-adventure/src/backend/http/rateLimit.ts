// Fixed-window rate limiting for API routes.
// Database mode: counters live in the RateLimit table, so every server instance shares them.
// Browser-storage mode: counters live in this server's memory (good enough for local testing).
import { NextRequest, NextResponse } from 'next/server';
import { USE_DATABASE } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';

export interface Rule {
  /** Counter name, e.g. `login-ip:1.2.3.4`. Keep it short; it is stored as the row key. */
  key: string;
  /** Requests allowed per window. */
  limit: number;
  /** Window length in seconds. */
  windowSec: number;
}

/**
 * The caller's IP, from headers a client cannot forge.
 * Vercel sets x-vercel-forwarded-for and x-real-ip itself. Elsewhere, the last x-forwarded-for entry
 * is the one our own proxy added; earlier entries come from the client and can be made up.
 */
export function clientIp(req: NextRequest): string {
  const vercel = req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
  if (vercel) return vercel;
  const real = req.headers.get('x-real-ip')?.trim();
  if (real) return real;
  const last = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim();
  return last || 'unknown';
}

// --- In-memory store (browser-storage mode) ---

const globalForLimits = globalThis as unknown as { __bnrRateLimits?: Map<string, { count: number; resetAt: number }> };
const memory = globalForLimits.__bnrRateLimits ?? new Map<string, { count: number; resetAt: number }>();
globalForLimits.__bnrRateLimits = memory;

function hitMemory(key: string, windowSec: number): { count: number; resetAt: number } {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowSec * 1000 };
    memory.set(key, fresh);
    return fresh;
  }
  entry.count += 1;
  return entry;
}

// --- Database store ---

async function hitDatabase(key: string, windowSec: number): Promise<{ count: number; resetAt: number }> {
  // One statement: start a new window if the old one ended, otherwise add one. Safe under concurrency.
  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now()
                       THEN now() + make_interval(secs => ${windowSec})
                       ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;

  // Now and then, clear finished windows so the table stays small.
  if (Math.random() < 0.01) {
    prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < now() - interval '1 hour'`.catch(() => {});
  }
  return { count: Number(rows[0].count), resetAt: rows[0].resetAt.getTime() };
}

/**
 * Counts one request against every rule. Returns a 429 response if any rule is over its limit,
 * or null to continue. If the limiter itself fails, the request is allowed (and the error logged).
 */
export async function tooMany(rules: Rule[], message = 'Too many attempts. Wait a few minutes and try again.') {
  try {
    let retryAfterSec = 0;
    for (const rule of rules) {
      const { count, resetAt } = USE_DATABASE
        ? await hitDatabase(rule.key, rule.windowSec)
        : hitMemory(rule.key, rule.windowSec);
      if (count > rule.limit) {
        retryAfterSec = Math.max(retryAfterSec, Math.ceil((resetAt - Date.now()) / 1000));
      }
    }
    if (!retryAfterSec) return null;
    return NextResponse.json(
      { error: message },
      { status: 429, headers: { 'Retry-After': String(Math.max(1, retryAfterSec)) } }
    );
  } catch (err) {
    console.error('Rate limiter failed; allowing request:', err);
    return null;
  }
}

export const MINUTE = 60;
export const HOUR = 60 * MINUTE;
