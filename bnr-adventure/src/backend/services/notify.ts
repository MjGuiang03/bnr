// Notifications: the one place that decides who hears about what, and how.
//
// Channels for each new inbox row:
// - In-app: always. Written before the request returns, so the bell count is right on the next fetch.
// - Web push: always, to every device where the user turned push on (src/backend/services/push.ts).
// - Email: per event (`email` below) and the user's email switch.
// Push and email go out after the response (next/server `after`), so a slow provider never slows a page.
// A failure here is logged and never undoes or fails the action that caused it.
// Database mode only. Browser-storage mode keeps its own demo notifications in src/shared/localStore.
import { after } from 'next/server';
import { prisma } from '@/backend/db/prisma';
import { USE_DATABASE } from '@/shared/config/features';
import type { Announcement, DepartureBatch, NotificationType, PaymentReceipt } from '@/shared/types';
import { appUrl, notificationEmail, sendEmails, type OutgoingEmail } from './email';
import { sendPushes, type OutgoingPush } from './push';

export interface NotifyInput {
  /** User ids. */
  to: string[];
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
  /** The same key for the same user is stored and emailed once (retries, double clicks, daily reminder runs). */
  dedupeKey?: string;
  announcementId?: string;
  /**
   * Leave out for in-app only.
   * 'always': security, payment results and schedule changes. 'optional': only if the user keeps email on.
   */
  email?: 'always' | 'optional';
  /** Users who switched off "Booking status updates" get nothing for this event, on any channel. */
  topic?: 'bookingUpdates';
}

interface Outgoing {
  mail: OutgoingEmail[];
  push: OutgoingPush[];
}
const nothing = (): Outgoing => ({ mail: [], push: [] });

/** Writes the in-app rows and returns what to send on the other channels. */
async function store(n: NotifyInput): Promise<Outgoing> {
  const ids = [...new Set(n.to.filter(Boolean))];
  if (!ids.length) return nothing();

  const users =
    n.email || n.topic
      ? await prisma.user.findMany({
          where: { id: { in: ids } },
          select: { id: true, name: true, email: true, emailNotifications: true, bookingUpdates: true },
        })
      : [];
  const muted = new Set(n.topic ? users.filter((u) => !u[n.topic!]).map((u) => u.id) : []);
  const recipients = ids.filter((id) => !muted.has(id));
  if (!recipients.length) return nothing();

  // skipDuplicates + the (userId, dedupeKey) unique key: only rows actually inserted come back.
  const inserted = await prisma.notification.createManyAndReturn({
    data: recipients.map((userId) => ({
      userId,
      type: n.type,
      title: n.title,
      message: n.message,
      linkUrl: n.linkUrl ?? null,
      dedupeKey: n.dedupeKey ?? null,
      announcementId: n.announcementId ?? null,
    })),
    skipDuplicates: true,
    select: { userId: true },
  });
  if (!inserted.length) return nothing();

  // Only users whose row was just stored hear about it on other channels (dedupe covers every channel).
  const fresh = new Set(inserted.map((r) => r.userId));
  const freshUsers = users.filter((u) => fresh.has(u.id));
  const url = n.linkUrl ? `${appUrl()}${n.linkUrl}` : undefined;

  const mail = n.email
    ? freshUsers
        // Deleted accounts get an "@deleted.invalid" address (src/app/api/account/delete).
        .filter((u) => !u.email.endsWith('.invalid') && (n.email === 'always' || u.emailNotifications))
        .map((u) => ({ to: u.email, ...notificationEmail(u.name, n.title, n.message, url) }))
    : [];

  const push = [...fresh].map((userId) => ({
    userId,
    title: n.title,
    body: n.message,
    url: n.linkUrl || '/notifications',
    tag: n.dedupeKey,
  }));

  return { mail, push };
}

/** Runs after the response when called inside a request; otherwise right away. */
function later(task: () => Promise<void>) {
  const run = () => task().catch((err) => console.error('Notification delivery failed:', err));
  try {
    after(run);
  } catch {
    void run();
  }
}

/** Sends one notification. Never throws. */
export async function notify(n: NotifyInput): Promise<void> {
  await notifyMany([n]);
}

/** Sends several notifications; their emails and pushes go out together. Never throws. */
export async function notifyMany(list: NotifyInput[]): Promise<void> {
  if (!USE_DATABASE || !list.length) return;
  const out = nothing();
  for (const n of list) {
    try {
      const o = await store(n);
      out.mail.push(...o.mail);
      out.push.push(...o.push);
    } catch (err) {
      console.error(`Notification "${n.title}" failed:`, err);
    }
  }
  if (out.mail.length || out.push.length) {
    later(async () => {
      await Promise.all([sendEmails(out.mail), sendPushes(out.push)]);
    });
  }
}

// --- Helpers ---

/** Wraps an event so it never throws and does nothing in browser-storage mode. */
function event<A extends unknown[]>(name: string, fn: (...args: A) => Promise<void>) {
  return async (...args: A): Promise<void> => {
    if (!USE_DATABASE) return;
    try {
      await fn(...args);
    } catch (err) {
      console.error(`Notification event ${name} failed:`, err);
    }
  };
}

async function idsWithRole(roles: ('USER' | 'COORDINATOR' | 'ADMIN')[]): Promise<string[]> {
  const rows = await prisma.user.findMany({ where: { role: { in: roles } }, select: { id: true } });
  return rows.map((r) => r.id);
}
const adminIds = () => idsWithRole(['ADMIN']);

/** "2027-01-05" → " on Jan 5, 2027". Empty for a missing date. */
export function onDate(iso?: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const d = new Date(`${iso}T00:00:00+08:00`);
  return ` on ${d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' })}`;
}

const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`;

interface BookingInfo {
  id: string;
  userId: string;
  adventureTitle: string;
  date?: string;
  status?: string;
}
interface Actor {
  id: string;
  name: string;
}

// --- Bookings ---

/** A traveler booked a trip. */
export const bookingCreated = event('bookingCreated', async (b: BookingInfo, travelerName: string) => {
  await notifyMany([
    {
      to: [b.userId],
      type: 'booking',
      title: 'Booking received',
      message: `Your booking for ${b.adventureTitle}${onDate(b.date)} is saved. Seats go to joiners who pay first, so upload your payment to secure yours.`,
      linkUrl: `/bookings/${b.id}/payment`,
      dedupeKey: `booking-created:${b.id}`,
      email: 'optional',
    },
    {
      to: (await adminIds()).filter((id) => id !== b.userId),
      type: 'booking',
      title: 'New booking',
      message: `${travelerName} booked ${b.adventureTitle}${onDate(b.date)}.`,
      linkUrl: '/admin/bookings',
      dedupeKey: `booking-created:${b.id}`,
    },
  ]);
});

const STATUS_COPY: Record<string, (b: BookingInfo) => { title: string; message: string; linkUrl: string }> = {
  confirmed: (b) => ({
    title: 'Booking confirmed',
    message: `Your slot for ${b.adventureTitle}${onDate(b.date)} is confirmed. See you on the trail.`,
    linkUrl: `/bookings/${b.id}`,
  }),
  completed: (b) => ({
    title: `Thanks for joining ${b.adventureTitle}`,
    message: 'We hope you had a great climb. Tell other travelers how it went: leave a review in My bookings.',
    linkUrl: '/my-bookings',
  }),
  cancelled: (b) => ({
    title: 'Booking cancelled',
    message: `Your booking for ${b.adventureTitle}${onDate(b.date)} was cancelled. Contact support if you didn’t expect this.`,
    linkUrl: `/bookings/${b.id}`,
  }),
  pending: (b) => ({
    title: 'Booking back to pending',
    message: `Your booking for ${b.adventureTitle}${onDate(b.date)} is pending again. We’ll update you once it’s confirmed.`,
    linkUrl: `/bookings/${b.id}`,
  }),
};

/** A booking's status changed. `before` is the booking as it was before the change. */
export const bookingStatusChanged = event('bookingStatusChanged', async (before: BookingInfo, next: string, actor: Actor) => {
  if (before.status === next) return;

  if (actor.id === before.userId) {
    // The traveler changed their own booking: tell the admins when they cancel.
    if (next !== 'cancelled') return;
    await notify({
      to: (await adminIds()).filter((id) => id !== actor.id),
      type: 'booking',
      title: 'Booking cancelled by traveler',
      message: `${actor.name} cancelled their booking for ${before.adventureTitle}${onDate(before.date)}.`,
      linkUrl: '/admin/bookings',
    });
    return;
  }

  const copy = STATUS_COPY[next];
  if (!copy) return;
  await notify({ to: [before.userId], type: 'booking', ...copy(before), email: 'optional', topic: 'bookingUpdates' });
});

// --- Payments ---

/** A traveler sent a payment receipt. */
export const receiptSubmitted = event('receiptSubmitted', async (r: PaymentReceipt, travelerName: string) => {
  await notifyMany([
    {
      to: [r.userId],
      type: 'payment',
      title: 'Receipt received',
      message: `Thanks! We got your ${peso(r.amount)} payment for ${r.adventureTitle}. We’ll check it and confirm your slot within 24 hours.`,
      linkUrl: `/bookings/${r.bookingId}`,
      dedupeKey: `receipt-received:${r.id}`,
      email: 'optional',
      topic: 'bookingUpdates',
    },
    {
      to: (await adminIds()).filter((id) => id !== r.userId),
      type: 'payment',
      title: 'Payment receipt to review',
      message: `${travelerName} sent ${peso(r.amount)} via ${String(r.paymentMethod).toUpperCase()} for ${r.adventureTitle}${r.referenceNumber ? ` (ref ${r.referenceNumber})` : ''}.`,
      linkUrl: '/admin/bookings?tab=review',
      dedupeKey: `receipt:${r.id}`,
    },
  ]);
});

/** A traveler signed the waiver for a booking. In-app only. */
export const waiverSigned = event('waiverSigned', async (b: BookingInfo) => {
  await notify({
    to: [b.userId],
    type: 'booking',
    title: 'Waiver signed',
    message: `You’re all set for ${b.adventureTitle}${onDate(b.date)}. Your coordinator will check you in at pickup.`,
    linkUrl: `/bookings/${b.id}`,
    dedupeKey: `waiver-signed:${b.id}`,
    topic: 'bookingUpdates',
  });
});

/** A traveler posted a review. In-app only. */
export const reviewPosted = event('reviewPosted', async (r: { id: string; userId: string; adventureTitle: string }) => {
  await notify({
    to: [r.userId],
    type: 'booking',
    title: 'Thanks for your review',
    message: `We got your Summit Logbook entry for ${r.adventureTitle}. Our team reads every one and uses it to improve our trips.`,
    linkUrl: '/my-bookings',
    dedupeKey: `review-posted:${r.id}`,
  });
});

/** An admin verified or rejected a receipt. */
export const paymentReviewed = event('paymentReviewed', async (r: PaymentReceipt) => {
  if (r.status === 'verified') {
    await notify({
      to: [r.userId],
      type: 'payment',
      title: 'Payment verified, slot confirmed',
      message: `Your payment for ${r.adventureTitle}${r.referenceNumber ? ` (ref ${r.referenceNumber})` : ''} is verified. See you on the trail.`,
      linkUrl: `/bookings/${r.bookingId}`,
      dedupeKey: `receipt-verified:${r.id}`,
      email: 'always',
    });
  } else if (r.status === 'rejected') {
    await notify({
      to: [r.userId],
      type: 'payment',
      title: 'Payment needs another look',
      message: `We couldn’t verify your payment for ${r.adventureTitle}: ${r.rejectionReason || 'Payment details could not be verified.'} Please upload a new receipt.`,
      linkUrl: `/bookings/${r.bookingId}/payment`,
      dedupeKey: `receipt-rejected:${r.id}`,
      email: 'always',
    });
  }
});

// --- Departures ---

/** An admin moved or cancelled a departure: tell everyone booked on it. */
export const departureChanged = event('departureChanged', async (before: DepartureBatch, after: DepartureBatch) => {
  const cancelled = after.status === 'cancelled' && before.status !== 'cancelled';
  const moved = after.departureDate !== before.departureDate || after.returnDate !== before.returnDate;
  if (!cancelled && !moved) return;

  const bookings = await prisma.booking.findMany({
    where: { batchId: after.id, status: { not: 'cancelled' } },
    select: { id: true, userId: true },
  });
  await notifyMany(
    bookings.map((b) =>
      cancelled
        ? {
            to: [b.userId],
            type: 'booking' as const,
            title: 'Departure cancelled',
            message: `The ${after.adventureTitle} departure${onDate(before.departureDate)} is cancelled. We’ll contact you about a refund or a move to another date.`,
            linkUrl: `/bookings/${b.id}`,
            dedupeKey: `departure-cancelled:${after.id}:${b.id}`,
            email: 'always' as const,
          }
        : {
            to: [b.userId],
            type: 'booking' as const,
            title: 'Departure date changed',
            message: `${after.adventureTitle} now leaves${onDate(after.departureDate)} and returns${onDate(after.returnDate)} (was${onDate(before.departureDate)}). Contact support if the new date doesn’t work for you.`,
            linkUrl: `/bookings/${b.id}`,
            email: 'always' as const,
          }
    )
  );
});

// --- Announcements ---

const ROLES_FOR_TARGET: Record<Announcement['targetRole'], ('USER' | 'COORDINATOR' | 'ADMIN')[]> = {
  all: ['USER', 'COORDINATOR', 'ADMIN'],
  users: ['USER'],
  coordinators: ['COORDINATOR'],
  admins: ['ADMIN'],
};

/** Copies an announcement to every targeted user. High priority ones are emailed too. */
export const announcementPublished = event('announcementPublished', async (a: Announcement) => {
  const to = (await idsWithRole(ROLES_FOR_TARGET[a.targetRole] || ['USER'])).filter((id) => id !== a.coordinatorId);
  await notify({
    to,
    type: 'advisory',
    title: a.title,
    message: a.content,
    dedupeKey: `announcement:${a.id}`,
    announcementId: a.id,
    email: a.priority === 'high' ? 'optional' : undefined,
  });
});

// --- Support ---

export const supportTicketCreated = event(
  'supportTicketCreated',
  async (t: { id: string; userId: string; userName: string; subject: string }) => {
    await notifyMany([
      {
        to: [t.userId],
        type: 'support',
        title: 'We got your message',
        message: `Thanks for reaching out about “${t.subject}”. Our team will reply soon.`,
        linkUrl: '/support',
        dedupeKey: `support-received:${t.id}`,
        email: 'optional',
      },
      {
        to: (await adminIds()).filter((id) => id !== t.userId),
        type: 'support',
        title: 'New support inquiry',
        message: `${t.userName}: ${t.subject}`,
        linkUrl: '/admin/support',
        dedupeKey: `support-created:${t.id}`,
      },
    ]);
  }
);

export const supportTicketResolved = event('supportTicketResolved', async (ticketId: string) => {
  const t = await prisma.supportTicket.findUnique({ where: { id: ticketId }, select: { id: true, userId: true, subject: true } });
  if (!t) return;
  await notify({
    to: [t.userId],
    type: 'support',
    title: 'Support request resolved',
    message: `We marked your request “${t.subject}” as resolved. Send a new message if you still need help.`,
    linkUrl: '/support',
    dedupeKey: `support-resolved:${t.id}`,
    email: 'optional',
  });
});

// --- Account security (always emailed) ---

async function supportContact(): Promise<string> {
  const config = await prisma.systemConfig.findUnique({ where: { id: 'default' }, select: { supportEmail: true } });
  return config?.supportEmail ? `contact us right away at ${config.supportEmail}` : 'contact support right away';
}

export const passwordChanged = event('passwordChanged', async (userId: string) => {
  await notify({
    to: [userId],
    type: 'account',
    title: 'Your password was changed',
    message: `The password for your Biyahe ni Ray account was just changed, and other devices were signed out. If you didn’t do this, ${await supportContact()}.`,
    email: 'always',
  });
});

const ROLE_NAMES: Record<string, string> = { USER: 'traveler', COORDINATOR: 'coordinator', ADMIN: 'administrator' };

export const roleChanged = event('roleChanged', async (userId: string, role: string) => {
  await notify({
    to: [userId],
    type: 'account',
    title: 'Your account role changed',
    message: `Your account is now a${role === 'ADMIN' ? 'n' : ''} ${ROLE_NAMES[role] || role.toLowerCase()} account. If you didn’t expect this, ${await supportContact()}.`,
    email: 'always',
  });
});
