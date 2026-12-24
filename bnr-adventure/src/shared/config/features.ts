// ─── FEATURE SWITCHES ───────────────────────────────────────────────
// Set these in .env (and on Vercel). Restart `npm run dev` after changing any of them.
// Data always lives in Postgres (DATABASE_URL); the old browser-storage mode was removed (ADR-032).

// Password reset + email verification. Needs RESEND_API_KEY / EMAIL_FROM.
export const EMAIL_AUTH_ENABLED = process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH === 'true';

// "Needs attention" list at the top of the admin dashboard.
export const ADMIN_TODO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_ADMIN_TODO === 'true';

// Web push. On when the public VAPID key is set (the server also needs VAPID_PRIVATE_KEY).
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
export const PUSH_ENABLED = Boolean(VAPID_PUBLIC_KEY);
