// Data helpers for pages and components. Each call goes to /api/rpc (src/frontend/data/rpc.ts),
// which checks the session and runs the matching function in src/backend/data against Postgres.
export * from '@/frontend/data/rpc';
