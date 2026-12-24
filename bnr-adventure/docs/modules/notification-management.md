# Notifications and announcements module

## 1. Overview

Users get notifications on three channels:

- **In-app**: bell icon and the Notifications page. Every notification.
- **Web push**: the browser's own notifications, on each device where the user turned push on. Every notification.
- **Email**: per event, and the user's email switch (section 4).

- A **notification** is a message to one user. Every row belongs to one user.
- An **announcement** (also "advisory") is a message that staff publish. It is copied to the inbox of each targeted user.
- All sending goes through `src/backend/services/notify.ts`. Data functions do not create notifications.

## 2. Responsibilities

- Make notifications for booking, payment, departure, support, announcement and account events.
- Email the events that need it, with the user's settings respected.
- Send daily reminders (payment, waiver, trip tomorrow) and delete old read notifications.
- Show the notification list with a type filter, and an unread count on every bell.
- Save each user's notification settings.

## 3. Source files

| File | Content |
|---|---|
| `src/backend/services/notify.ts` | `notify`, `notifyMany`, and one function per event (section 4) |
| `src/backend/services/reminders.ts` | `sendDailyReminders` |
| `src/backend/services/email.ts` | `notificationEmail` template, `sendEmails` (Resend batch endpoint), `escapeHtml` |
| `src/backend/services/push.ts` | `sendPushes` (web-push with VAPID keys), removes devices the push service reports gone |
| `src/backend/data/prisma/pushSubscriptions.ts` | `createPushSubscription` (upsert by endpoint, max 10 devices per user), `deletePushSubscription` |
| `public/sw.js` | Service worker: shows the push, opens the link on click, tells open tabs to refresh the bell |
| `src/frontend/lib/push.ts` | `pushSupport`, `pushState`, `enablePush`, `disablePush` for this device |
| `src/app/manifest.ts` | Web app manifest. iPhone and iPad need it (from the Home Screen) for push. |
| `src/app/api/cron/reminders/route.ts` | Daily cron entry point. Needs `CRON_SECRET`. |
| `vercel.json` | Runs the cron at `0 0 * * *` (08:00 Manila time) |
| `src/backend/data/prisma/notifications.ts` | `getAllNotifications`, `listNotifications`, `getNotificationById`, `markNotificationAsRead`, `markAllNotificationsAsRead`, `getUnreadNotificationCount` |
| `src/backend/data/prisma/users.ts` | `updateNotificationPrefs` |
| `src/frontend/hooks/useUnreadCount.ts` | Shared unread count for the bells; `notificationsChanged()` refreshes them |
| `src/frontend/components/notifications/NotificationCenter.tsx` | List (25 a page from the server), filter by type with counts, mark read, mark all read. Read marks show at once. |
| `src/app/(member)/(shell)/notifications/page.tsx`, `src/app/admin/notifications/page.tsx` | Show `NotificationCenter` for the signed-in user |
| `src/app/(member)/(shell)/settings/page.tsx` | Notification switches, saved on change. A switch moves at once and goes back if the save fails. |
| `src/frontend/components/layout/AppHeader.tsx`, `MobileShell.tsx`, `src/app/admin/layout.tsx` | Bell with unread count |
| `src/app/admin/announcements/page.tsx` | Publish and delete announcements, 25 a page |

## 4. Notification sources

Every row also goes to web push. "Email" column: **always** = sent even with email notifications off. **optional** = sent only if `emailNotifications` is on. **—** = no email.

| Event | Called from | Receiver | `type` | Email |
|---|---|---|---|---|
| Booking made | `POST /api/bookings` | Traveler; each `ADMIN` | `booking` | optional (traveler) |
| Staff confirms, completes, cancels or reopens a booking | RPC `updateBookingStatus`, `PUT /api/bookings/[id]` | Traveler, unless `bookingUpdates` is off | `booking` | optional |
| Traveler cancels own booking | same | Each `ADMIN` | `booking` | — |
| Receipt submitted | RPC `createPaymentReceipt`, `POST /api/bookings/[id]/payment` | Each `ADMIN` | `payment` | — |
| Payment verified or rejected | RPC `updatePaymentReceiptStatus` | Traveler | `payment` | always |
| Departure date moved or departure cancelled | RPC `updateDepartureBatch` | Each traveler with an active booking on it | `booking` | always |
| Announcement published | RPC `createAnnouncement` | Users with the target role, not the author | `advisory` | optional, `high` priority only |
| Support ticket made | RPC `createSupportTicket` | Each `ADMIN` | `support` | — |
| Support ticket resolved | RPC `resolveSupportTicket` | Ticket owner | `support` | optional |
| Password changed or reset | `POST /api/auth/password`, `POST /api/auth/reset-password` | That user | `account` | always |
| Role changed | RPC `updateUserRole`, `PUT /api/admin/users` | That user | `account` | always |
| Unpaid booking 2+ days old, trip still ahead | Daily cron | Traveler | `payment` | optional |
| Confirmed booking, waiver not signed, trip within 3 days | Daily cron | Traveler | `booking` | optional |
| Confirmed booking, trip tomorrow | Daily cron | Traveler | `booking` | optional |

Announcement targets: `all` → every role, `users` → `USER`, `coordinators` → `COORDINATOR`, `admins` → `ADMIN`.

## 5. Database dependencies

- `Notification`: `userId`, `type`, `read`, `linkUrl`, `dedupeKey`, `announcementId` (foreign key to `Announcement`, `ON DELETE CASCADE`). Unique key `(userId, dedupeKey)`.
- `User.emailNotifications`, `User.bookingUpdates` (both default `true`).
- `PushSubscription`: `userId` (foreign key, `ON DELETE CASCADE`), `endpoint` (unique), `p256dh`, `auth`. One row per device.
- Migration `20261219000000_notification_delivery` adds the notification columns. It also copies old `userId = 'all'` rows to every user, deletes them, and changes old admin support alerts from `coordinator` to `support`.
- Migration `20261219120000_web_push` adds `PushSubscription`.
- Account deletion (`/api/account/delete`) removes the user's push devices and turns email off. The data export lists the notification settings and push devices (push service host only).

## 6. API endpoints

| RPC function | Access | Behavior |
|---|---|---|
| `getAllNotifications` | User | Own rows. An admin with no `userId` argument gets all rows. Max 200. |
| `listNotifications` | User | One page (25) of own rows, newest first, with the count of each type and of unread rows |
| `markNotificationAsRead` | User | Own rows only |
| `markAllNotificationsAsRead` | User | Own unread rows |
| `getUnreadNotificationCount` | User | Count of own unread rows |
| `updateNotificationPrefs` | User | `{ emailNotifications?, bookingUpdates? }` (`notificationPrefsSchema`). |
| `createPushSubscription` | User | Saves this device (`pushSubscriptionSchema`: `https` endpoint, base64url keys). Moves the device if another user had it. |
| `deletePushSubscription` | User | Removes the user's own device by endpoint. Called on turn-off and on log out. |
| `getAllAnnouncements` | User | All announcements |
| `createAnnouncement` | Staff | Audit log `Published advisory`, then copies to inboxes |
| `deleteAnnouncement` | Admin | Its inbox copies are deleted too |

`GET /api/cron/reminders`: needs `Authorization: Bearer $CRON_SECRET`. Returns counts: `paymentReminders`, `waiverReminders`, `tripReminders`, `deleted`.

## 7. Business logic

- **Order:** In-app rows are written before the request returns. Emails and pushes are sent after the response with `after()` from `next/server`.
- **Failures:** A failed notification is logged. It never fails or undoes the action that caused it.
- **Dedupe:** An event with a `dedupeKey` (for example `booking-created:<id>`, `remind-trip:<id>`) is stored once per user. Only newly stored rows are emailed. Double submits, retries and repeat cron runs send nothing new.
- **Settings:** `bookingUpdates = false` mutes staff booking-status notices on every channel. `emailNotifications = false` stops optional emails. Push is per device: Settings shows "Push notifications on this device".
- **Dedupe covers every channel:** push and email go only to users whose inbox row was just stored.
- **Push:** Payload `{ title, body (max 500), url, tag }`; `tag` is the dedupe key, so a repeat replaces instead of stacking. TTL 24 hours. 10 sends at a time. A 404 or 410 from the push service deletes that device. Without VAPID keys, push is skipped.
- **Log out** removes this device's push subscription first (at most 3 seconds), so a shared computer stops showing the last user's notifications.
- **Emails:** One template (`notificationEmail`). All text is HTML-escaped. Sent with Resend's batch endpoint, 100 per request. Without `RESEND_API_KEY` or `EMAIL_FROM`, each email is written to the server console.
- **Departure move:** Updating `departureDate` also updates `Booking.date` for bookings on that departure, so pages and reminders use the new date.
- **Clean-up:** The daily cron deletes read notifications older than 90 days.
- **Unread count:** The bells poll every 60 seconds while the tab is visible, refresh on window focus, and refresh right after marking read. Bells on one page share one request (SWR), and the count stays cached when the user moves to another page.

## 8. Error handling

- `markNotificationAsRead` returns `false` if the notification is missing or belongs to another user.
- The settings page undoes a switch and shows the error if saving fails.

## 9. Dependencies

- [Payment management](payment-management.md)
- [Booking management](booking-management.md)
- [Departure schedules](departure-schedules.md)
- [Community and support](community-and-support.md)

## 10. Known limitations

- No admin page calls `resolveSupportTicket` yet ([KI-03](../debugging/known-issues.md#ki-03)), so the "resolved" notice is sent only once that page exists.
- iPhone and iPad get push only from the Home Screen app (iOS 16.4+). Settings explains this when it detects iOS Safari.
- Changing the VAPID keys cuts off every device that turned push on; users must turn it on again.
- `Announcement.isRead` is still one value for everyone. No page uses it; inbox read state is per user.
- On Vercel Hobby, cron jobs run once a day and may start any time within the scheduled hour.
