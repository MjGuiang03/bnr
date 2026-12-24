# Authentication API

Files: `src/app/api/auth/*/route.ts`. Module: [authentication](../modules/authentication.md).

## Session cookie

| Property | Value |
|---|---|
| Name | `bnr-token` |
| Content | JWT, HS256, payload `{ id, email, name, role, iat, exp }` |
| Lifetime | 7 days (`maxAge` and JWT `exp`) |
| `httpOnly` | `true` |
| `secure` | `true` when `NODE_ENV=production` |
| `sameSite` | `lax` |
| `path` | `/` |

Login and registration also clear the old cookie `bnr-role`.

## Endpoints

### POST `/api/auth/register`

| Item | Value |
|---|---|
| Access | Public |
| Body | `name` (required), `email` (required, valid format), `password` (required, 8+ characters), `phone`, `emergencyContact` (optional) |
| Response 201 | `{ "user": User }` and `Set-Cookie: bnr-token` |
| Errors | 400 `Name, email and password are required.`, 400 `Enter a valid email address.`, 400 `Use at least 8 characters for your password.`, 409 `An account with this email already exists. Log in instead.`, 500 `We couldn’t create your account. Try again.` |
| Side effect | When email auth is on: sends a verification email in the background |

The role is always `USER`.

Example:

```json
{ "name": "Juan Dela Cruz", "email": "juan@example.com", "password": "<8+ characters>", "phone": "0917 000 0000" }
```

### POST `/api/auth/login`

| Item | Value |
|---|---|
| Access | Public |
| Body | `email`, `password` |
| Response 200 | `{ "user": { id, name, email, phone?, emergencyContact?, role } }` and `Set-Cookie: bnr-token` |
| Errors | 400 `Enter your email and password.`, 401 `Email or password is incorrect.`, 500 `We couldn’t sign you in. Try again.` |

The email search is case insensitive. The login page sends `ADMIN` users to `/admin` and others to `/home`, or to the `next` URL if it is a local path.

### POST `/api/auth/logout`

| Item | Value |
|---|---|
| Access | Public |
| Response 200 | `{ "ok": true }` and cookies cleared |

### GET `/api/auth/me`

| Item | Value |
|---|---|
| Access | User |
| Response 200 | `{ "user": User }` (from the database, not from the JWT), `Cache-Control: no-store` |
| Response 401 | `{ "user": null }` if no session, or the user does not exist. When the cookie can never work again (bad or expired signature, account deleted, password changed), the response also removes it. A check that could not run (database down) answers 401 but keeps the cookie. |

### POST `/api/auth/password`

Changes the password of the logged-in user.

| Item | Value |
|---|---|
| Access | User |
| Body | `currentPassword`, `newPassword` (8+ characters) |
| Response 200 | `{ "ok": true }` |
| Errors | 400 `Enter your current and new password.`, 400 `Use at least 8 characters for your new password.`, 401, 403 `Current password is incorrect.` |
| Data mode | Database only. Uses `prisma` directly. |

### POST `/api/auth/forgot-password`

| Item | Value |
|---|---|
| Access | Public |
| Needs | `EMAIL_AUTH_ENABLED` |
| Body | `email` |
| Response 200 | Always `{ "ok": true, "message": "If that email has an account, a reset link is on its way." }` |
| Errors | 404 `Password reset is not turned on yet.` |
| Side effect | If the user exists: makes a `reset_password` token (1 hour) and sends `<APP_URL>/reset-password?token=<raw>` |

### POST `/api/auth/reset-password`

| Item | Value |
|---|---|
| Access | Public, with a token |
| Needs | `EMAIL_AUTH_ENABLED` |
| Body | `token`, `newPassword` (8+ characters) |
| Response 200 | `{ "ok": true }` |
| Errors | 400 `Use at least 8 characters for your new password.`, 400 `This reset link has expired or was already used. Ask for a new one.`, 404 |
| Side effect | Sets the new password hash and `emailVerified` |

The user is not logged in after a reset. The page sends the user to log in. **Not verified** in the page.

### POST `/api/auth/send-verification`

| Item | Value |
|---|---|
| Access | User |
| Needs | `EMAIL_AUTH_ENABLED` |
| Response 200 | `{ "ok": true }` or `{ "ok": true, "alreadyVerified": true }` |
| Errors | 401, 404 `Account not found.`, 404 (feature off), 502 `We couldn’t send the email. Try again in a minute.` |
| Side effect | Makes a `verify_email` token (24 hours) and sends `<APP_URL>/api/auth/verify-email?token=<raw>` |

### GET `/api/auth/verify-email?token=<raw>`

| Item | Value |
|---|---|
| Access | Public, with a token |
| Response | Redirect (307) |

| Result | Redirect to |
|---|---|
| Feature off | `/home` |
| Token bad, used, or expired | `/home?verified=expired` |
| Success | `/home?verified=1` |

## Token rules

- Raw token: 32 random bytes, base64url. It exists only in the email.
- The database keeps the SHA-256 hex hash.
- A new token marks older unused tokens of the same type and user as used.
- A token works one time. The claim uses `updateMany` with `usedAt: null`, so two parallel requests cannot both use it.

## Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as /api/auth/register
  participant D as Data layer
  participant T as authTokens
  participant E as Resend

  B->>R: POST {name, email, password}
  R->>R: Validate
  R->>D: getUserByEmail
  R->>D: createUser (bcrypt hash, role USER)
  opt EMAIL_AUTH_ENABLED
    R-)T: issueToken(verify_email)
    T-)E: sendEmail(link)
  end
  R-->>B: 201 {user} + Set-Cookie bnr-token
```
