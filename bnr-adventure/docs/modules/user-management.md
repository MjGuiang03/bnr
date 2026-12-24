# User management module

## 1. Overview

This module keeps user profiles and roles. Users edit their own profile. Admins see all users, make accounts, and change roles.

## 2. Responsibilities

- Show and edit the profile (name, phone, emergency contact, avatar).
- Change the password (see [authentication](authentication.md)).
- Show booking counts on the profile page.
- Let admins list users, make accounts with any role, and change roles.

## 3. Source files

| File | Content |
|---|---|
| `src/app/(member)/(shell)/profile/page.tsx` | Profile summary, booking counts (from the cached `getMyBookingsView`) |
| `src/app/(member)/(shell)/settings/page.tsx` | Edit name, change password, notification switches, download or delete the account |
| `src/app/admin/users/page.tsx` | User list (25 a page from the server, search by name or email), role filter with counts, role change, new account form |
| `src/app/api/admin/users/route.ts` | `GET`, `POST`, `PUT` |
| `src/backend/data/prisma/` | `getAllUsers`, `listUsers`, `getUserById`, `getUserByEmail`, `createUser`, `updateUser`, `updateUserRole`, `getUserStats` |

## 4. Important functions

| Function | Behavior |
|---|---|
| `updateUser(userId, data)` | Changes only `name`, `phone`, `emergencyContact`, `avatar`. Hashes `password` if given. |
| `updateUserRole(userId, role)` | Changes the role. Returns `false` if the user does not exist. |
| `getUserStats(userId)` | Returns `totalBookings` and `completedTrips`. |
| `updateUser` in `db.remote.ts` | Also updates the cached profile when the user edits their own profile. |

## 5. Database dependencies

Table `User`. See [database schema](../database/database-schema.md#table-user).

## 6. API endpoints

| Method | Path or RPC | Access | Purpose |
|---|---|---|---|
| GET | `/api/admin/users` | Admin | List users without passwords |
| POST | `/api/admin/users` | Admin | Make an account with a role |
| PUT | `/api/admin/users` | Admin | Change a role |
| RPC | `getAllUsers` | Staff | List users |
| RPC | `listUsers` | Admin | One page of users, with the count of each role |
| RPC | `getUserById` | Self or staff | One user |
| RPC | `updateUser` | Self or admin | Edit profile |
| RPC | `updateUserRole` | Admin | Change a role, with audit log |
| RPC | `getUserStats` | Self or staff | Booking counts |

## 7. Inputs and outputs

- `POST /api/admin/users`: `{ name, email, password, role }`. Returns `201` with the user. An unknown role becomes `USER`.
- `PUT /api/admin/users`: `{ userId, role }`. Returns `{ success: true }`.

## 8. Validation rules

- Name, email, and password are required to make an account.
- Password has 8 or more characters.
- Email must be unique (409).
- Role must be `USER`, `COORDINATOR`, or `ADMIN`.
- An admin cannot change their own role (403).

## 9. Business logic

- Only admins make staff accounts. Registration always makes `USER`.
- `POST /api/admin/users` writes an audit log `Created account`.
- RPC `updateUserRole` writes an audit log `Changed user role`. `PUT /api/admin/users` does not. See [KI-24](../debugging/known-issues.md#ki-24).
- The admin users page uses `listUsers` and `updateUserRole` (RPC) and `POST /api/admin/users`. A role change shows at once. If the server refuses it, the old role comes back and an error message shows.

## 10. Error handling

| Case | Status | Message |
|---|---|---|
| Missing fields | 400 | `Name, email and password are required.` |
| Short password | 400 | `Use at least 8 characters for the password.` |
| Email exists | 409 | `An account with this email already exists.` |
| Own role | 403 | `You cannot change your own role.` |
| User not found | 404 | `User not found.` |

## 11. Dependencies

- [Authentication](authentication.md): session and role checks.
- [Administration](admin-management.md): audit logs.

## 12. Known limitations

- No function to delete or disable a user.
- A role change does not change the role in the user's current session. [KI-14](../debugging/known-issues.md#ki-14)
- The settings page changes only the name. `phone` and `emergencyContact` are set at registration. Other edit paths are **not verified**.
- No avatar upload. The `avatar` column exists.
