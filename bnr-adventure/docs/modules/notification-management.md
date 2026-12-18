# Notifications and announcements module

## 1. Overview

The application has in-app notifications only. It does not send push messages, SMS, or booking emails.

- A **notification** is a message to one user, or to all users (`userId = 'all'`).
- An **announcement** (also "advisory") is a message that an admin publishes. It can also make a notification for all users.

## 2. Responsibilities

- Make notifications for payment events, support tickets, and announcements.
- Show the notification list with a type filter.
- Mark notifications as read.
- Show an unread count in the app bar.
- Let admins publish and delete announcements.

## 3. Source files

| File | Content |
|---|---|
| `src/app/(member)/notifications/page.tsx` | List, filter by type, mark read, mark all read |
| `src/frontend/components/layout/MobileShell.tsx` | Unread count in the top bar |
| `src/app/admin/announcements/page.tsx` | Publish and delete announcements |
| `src/backend/data/prisma/` | `createNotification`, `getAllNotifications`, `getNotificationById`, `markNotificationAsRead`, `markAllNotificationsAsRead`, `createAnnouncement`, `getAllAnnouncements`, `deleteAnnouncement` |

## 4. Notification sources

| Event | Function | Receiver | `type` |
|---|---|---|---|
| Receipt submitted | `createPaymentReceipt` | Each `ADMIN` | `payment` |
| Payment verified | `updatePaymentReceiptStatus` | Traveler | `payment` |
| Payment rejected | `updatePaymentReceiptStatus` | Traveler | `payment` |
| Support ticket made | `createSupportTicket` | Each `ADMIN` | `coordinator` |
| Announcement for `all` or `users` | `createAnnouncement` | `all` | `advisory` |

The type `booking` exists in the TypeScript type. No code in database mode makes a notification of this type. Verified by search.

## 5. Database dependencies

`Notification`, `Announcement`, `User` (to find admins).

## 6. API endpoints

| RPC function | Access | Behavior |
|---|---|---|
| `getAllNotifications` | User | Own rows and `all` rows. An admin with no `userId` argument gets all rows. Max 200. |
| `markNotificationAsRead` | User | Own row: sets `read`. `all` row: returns `true` and saves nothing. |
| `markAllNotificationsAsRead` | User | Sets `read` on own rows only |
| `getAllAnnouncements` | User | All announcements |
| `createAnnouncement` | Staff | Audit log `Published advisory` |
| `deleteAnnouncement` | Admin | |

## 7. Inputs and outputs

`createAnnouncement(title, content, targetRole, priority)`:

- `targetRole`: `all`, `users`, `coordinators`, `admins`
- `priority`: `low`, `medium`, `high`

## 8. Validation rules

The server does not validate announcement fields. The admin page does the checks.

## 9. Business logic

- `startDate` is the time of creation. `endDate` is 7 days later. No code uses `endDate` to hide an announcement. **Verified** in `data.prisma.ts`; page use is **not verified**.
- Only `all` and `users` targets make a notification. `coordinators` and `admins` targets do not.
- `Announcement.isRead` is one value for all users. It is not a per-user state.

## 10. Error handling

`markNotificationAsRead` returns `false` if the notification is missing or belongs to another user.

## 11. Dependencies

- [Payment management](payment-management.md)
- [Community and support](community-and-support.md)

## 12. Known limitations

- Read state of `all` notifications is not saved. After a reload they are unread again. [KI-02](../debugging/known-issues.md#ki-02)
- No email, SMS, or push delivery. **Not yet implemented.**
- No trip reminders. **Not yet implemented.**
- No notification when a booking is made, cancelled, or when a departure is cancelled.
- Notifications are not deleted. The list shows the newest 200.
