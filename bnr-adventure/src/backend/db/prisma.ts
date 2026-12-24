import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Prisma 7 talks to Postgres through the `pg` driver. DATABASE_URL is the pooled Neon URL.
// The timeouts match Prisma 6, whose defaults were 5 s to connect and 300 s idle
// (pg's own defaults are no connect timeout and 10 s idle).
function createClient() {
  // All data lives in Postgres (ADR-032). Stop at once with a clear message instead of failing on the first query.
  if (!isDatabaseConfigured() && process.env.NEXT_PHASE !== 'phase-production-build') {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and set the Neon connection string.');
  }
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 300_000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && !url.includes('USER:PASSWORD@HOST'));
}
