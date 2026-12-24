// Prisma CLI settings (Prisma 7). The CLI does not read .env by itself, so dotenv loads it here.
// Migrations use the direct (unpooled) Neon URL; the app connects through the pooled DATABASE_URL
// in src/backend/db/prisma.ts.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.mjs',
  },
  datasource: {
    // Not env(): that throws when the variable is missing, and `prisma generate` runs on install
    // (for example on Vercel) where no database URL is needed.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || '',
  },
});
