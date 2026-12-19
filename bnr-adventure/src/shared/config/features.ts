// ─── FEATURE SWITCHES ───────────────────────────────────────────────
// Set these in .env (and on Vercel). Restart `npm run dev` after changing any of them.

// false → browser storage, like before (easy local testing)
// true  → Neon Postgres + server-checked access (use for real users)
export const USE_DATABASE = process.env.NEXT_PUBLIC_USE_DATABASE === 'true';

// Password reset + email verification. Needs USE_DATABASE=true and RESEND_API_KEY / EMAIL_FROM.
export const EMAIL_AUTH_ENABLED = USE_DATABASE && process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH === 'true';

// "Needs attention" list at the top of the admin dashboard. Works in both data modes.
export const ADMIN_TODO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_ADMIN_TODO === 'true';

// Web push. On when the public VAPID key is set (the server also needs VAPID_PRIVATE_KEY).
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
export const PUSH_ENABLED = USE_DATABASE && Boolean(VAPID_PUBLIC_KEY);
