# Authentication module

## 1. Overview

This module identifies users and controls access. It covers registration, login, logout, session, password change, password reset, email verification, and role checks.

## 2. Responsibilities

- Make accounts with hashed passwords.
- Make and read a signed session cookie.
- Block admin pages for users who are not `ADMIN`.
- Give access helpers to API routes.
- Send one-time links for password reset and email verification (behind a feature switch).

## 3. Source files

| File | Content |
|---|---|
| `src/backend/auth/session.ts` | `SESSION_COOKIE` (`bnr-token`), `signSession`, `readSession`, `setSessionCookie`, `clearSessionCookie`, `isStaff`, `isAdmin` |
| `src/backend/auth/guards.ts` | `requireUser`, `requireAdmin`, `requireOwnBooking`, `deny` |
| `src/backend/auth/password.ts` | `hashPassword` (bcrypt, cost 10), `verifyPassword`, `hasPermission` (not used) |
| `src/backend/auth/tokens.ts` | `issueToken`, `consumeToken` |
| `src/backend/services/email.ts` | `sendEmail`, `verifyEmailMessage`, `resetPasswordMessage`, `appUrl` |
| `src/proxy.ts` | Guard for `/admin/:path*`. Sends signed-in users from `/` to `/home` or `/admin` (not when the URL has `?auth=`), and admins from member pages to `/admin`. |
| `src/frontend/hooks/useSession.ts` | Session in the browser (SWR) |
| `src/frontend/hooks/useAppAuth.ts` | `useAppAuth`, and `useMemberGuard` (sign-in check of the member shell layout) |
| `src/frontend/data/rpc.ts` | `setCurrentUser`, `getCurrentUser`, `logout` (profile cache in `localStorage`) |
| `src/app/api/auth/*/route.ts` | 9 endpoints |
| `src/frontend/components/auth/AuthModal.tsx`, `src/app/(public)/LandingAuth.tsx` | Login and registration panel on the landing page. `/login` and `/register` are redirects in `next.config.js` to `/?auth=login` and `/?auth=signup`. |
| `src/app/(auth)/forgot-password/page.tsx`, `src/app/(auth)/reset-password/page.tsx`, `src/frontend/components/auth/AuthCard.tsx` | Password reset UI |
| `src/frontend/components/auth/EmailVerifyNotice.tsx` | "Confirm your email" notice |

## 4. Important functions

| Function | Behavior |
|---|---|
| `signSession(session)` | Makes a JWT with HS256. Payload: `id`, `email`, `name`, `role`. Expiry: 7 days. |
| `readSession(req)` | Reads cookie `bnr-token`. Verifies the JWT. Returns `null` if the cookie is missing, the signature is bad, or the JWT is expired. |
| `setSessionCookie(res, session)` | Sets `bnr-token`: `httpOnly`, `sameSite: 'lax'`, `path: '/'`, `maxAge` 7 days, `secure` in production. Clears the old cookie `bnr-role`. |
| `clearSessionCookie(res)` | Clears `bnr-token` and `bnr-role`. |
| `secretKey()` | Reads `JWT_SECRET`. Throws if it is missing or shorter than 32 characters. |
| `issueToken(userId, type)` | Makes 32 random bytes (base64url). Marks older unused tokens of the same type as used. Saves the SHA-256 hash. Returns the raw token. |
| `consumeToken(raw, type)` | Finds the hash. Rejects unknown, wrong type, used, or expired tokens. Marks it used with a conditional update. Returns the user ID or `null`. |
| `useSession()` | Shows the cached profile at once, then confirms it with `GET /api/auth/me` through SWR. All components share one request, which runs again at most once a minute. On 401, clears the profile and all cached data. |
| `useMemberGuard()` | Used by `src/app/(member)/(shell)/layout.tsx`. A signed-out user goes to the login panel, `/?auth=login&next=<path>`. An admin goes to `/admin`. |
| `checkSession(req)` | `src/backend/auth/currentSession.ts`. The session, and whether the cookie can never work again. `getSession` uses it; `GET /api/auth/me` removes such a cookie, so `src/proxy.ts`, which checks only the signature, stops treating the browser as signed in. |

## 5. Database dependencies

- `User`: `email`, `password`, `role`, `emailVerified`.
- `AuthToken`: one-time tokens.

## 6. API endpoints

See [Authentication API](../api/authentication-api.md).

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | User |
| POST | `/api/auth/password` | User |
| POST | `/api/auth/forgot-password` | Public. Needs email auth. |
| POST | `/api/auth/reset-password` | Public with token. Needs email auth. |
| POST | `/api/auth/send-verification` | User. Needs email auth. |
| GET | `/api/auth/verify-email?token=` | Public with token. Needs email auth. |

## 7. Inputs and outputs

| Flow | Input | Output |
|---|---|---|
| Register | `name`, `email`, `password`, `phone?`, `emergencyContact?` | `201 { user }` and session cookie |
| Login | `email`, `password` | `200 { user }` and session cookie |
| Session check | Cookie | `200 { user }` or `401 { user: null }` |

## 8. Validation rules

| Rule | Where |
|---|---|
| Name, email, password are required. | `register` |
| Email matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. | `register` |
| Password has 8 or more characters. | `register`, `password`, `reset-password`, `admin/users` POST |
| Email is unique, case insensitive. | `register` (409), `admin/users` POST (409) |
| Current password must be correct to change it. | `password` (403) |
| Email is saved in lower case. | `createUser` in `data.prisma.ts` |

## 9. Business logic

- Registration always makes a `USER`. Only an admin can change a role. See [ADR-022](../decisions/records/ADR-022-registration-creates-traveler-only.md).
- After registration, the user is logged in at once.
- When email auth is on, registration sends a verification link in the background. A failure does not stop the registration.
- The account works before email verification. Verification is information only.
- A successful password reset also sets `emailVerified`. Code comment: "A reset proves the user controls the inbox."
- `forgot-password` gives the same answer for all emails. Code comment: this stops a person from finding which emails have accounts.
- Logout clears the cookie on the server and the profile cache in the browser.
- Login signs in only when the stored password is a bcrypt hash (starts with `$2`) that matches. A value stored as plain text never signs in ([KI-20](../debugging/known-issues.md#ki-20), fixed).

## 10. Authorization

| Layer | Rule |
|---|---|
| Middleware (`/admin/*`) | No session: redirect to `/?auth=login&next=<path>` (the login panel). Role not `ADMIN`: redirect to `/home`. |
| Middleware (`/`) | Signed-in user: redirect to `/home`, or `/admin` for an admin, unless the URL has `?auth=`. |
| REST routes | `requireUser`, `requireAdmin`, `requireOwnBooking` |
| RPC | `needUser`, `needStaff`, `needAdmin`, `selfOrStaff`, `ownBooking`. See [RPC reference](../api/rpc-reference.md). |
| Browser | `useMemberGuard`, the admin layout check and page checks. Display only. Not a security control. |

The role is in the JWT. A role change takes effect only after the user logs in again, or after the JWT expires. See [KI-14](../debugging/known-issues.md#ki-14).

## 11. Error handling

| Case | Status | Message |
|---|---|---|
| No session | 401 | `Log in to continue.` |
| Not admin | 403 | `Administrator access required.` |
| Wrong email or password | 401 | `Email or password is incorrect.` |
| Email exists | 409 | `An account with this email already exists. Log in instead.` |
| Email auth off | 404 | `Password reset is not turned on yet.` |
| Expired reset link | 400 | `This reset link has expired or was already used. Ask for a new one.` |
| Email send failure | 502 | `We couldn’t send the email. Try again in a minute.` |
| Server error | 500 | `We couldn’t sign you in. Try again.` and others |

## 12. Dependencies on other modules

- [User management](user-management.md): roles and profile.
- All other modules use the session for access control.

## 13. Known limitations

- No rate limit on login or password reset. [KI-19](../debugging/known-issues.md#ki-19)
- No way to end all sessions of a user. A JWT stays valid until it expires.

## Related decisions

- [ADR-007: JWT session cookie with jose](../decisions/records/ADR-007-jwt-session-cookie-with-jose.md)
- [ADR-008: bcrypt password hashing](../decisions/records/ADR-008-bcrypt-password-hashing.md)
- [ADR-016: Hashed one-time email tokens](../decisions/records/ADR-016-hashed-one-time-email-tokens.md)
