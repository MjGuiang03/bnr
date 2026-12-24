// One endpoint for the browser-side helpers in src/frontend/data/client.ts.
// Every function is listed with who may call it; the session comes from the httpOnly cookie,
// never from the request body.
import { NextRequest, NextResponse } from 'next/server';
import * as data from '@/backend/data';
import * as cached from '@/backend/data/cached';
import { isAdmin, isStaff, type Session } from '@/backend/auth/session';
import { getSession, forgetAuthState } from '@/backend/auth/currentSession';
import { tooMany, clientIp, MINUTE } from '@/backend/http/rateLimit';
import { resolveReceiptUpload } from '@/backend/services/receipts';
import * as notices from '@/backend/services/notify';
import { arg, InvalidInput } from '@/backend/http/validate';
import * as v from '@/shared/validation';
import { z } from 'zod';
import type { BookingView, UserRole } from '@/shared/types';

// Functions that change data. Only these are rate limited, so page loads cost no extra database query.
const isWrite = (fn: string) => /^(create|update|delete|toggle|mark|submit|resolve)/.test(fn);

class Denied extends Error {}

type Handler = (s: Session | null, args: any[]) => Promise<unknown>;

const needUser = (s: Session | null): Session => {
  if (!s) throw new Denied('Log in to continue.');
  return s;
};
const needStaff = (s: Session | null): Session => {
  if (!isStaff(s)) throw new Denied('Staff access required.');
  return s!;
};
const needAdmin = (s: Session | null): Session => {
  if (!isAdmin(s)) throw new Denied('Administrator access required.');
  return s!;
};
/** The user themself, or staff. */
const selfOrStaff = (s: Session | null, userId: string) => {
  const me = needUser(s);
  if (me.id !== userId && !isStaff(me)) throw new Denied('Not allowed.');
  return me;
};
async function ownBooking(s: Session | null, bookingId: string) {
  const me = needUser(s);
  const b = await data.getBookingById(bookingId);
  if (!b) throw new Denied('Booking not found.');
  if (b.userId !== me.id && !isStaff(me)) throw new Denied('Not allowed.');
  return { me, booking: b };
}
const audit = (s: Session, action: string, category: any, targetId: string, details: string) =>
  data.createAuditLog({ actorId: s.id, actorName: s.name, actorRole: s.role, action, category, targetId, details }).catch(() => {});

// Argument shapes for the RPC functions. Shared rules come from src/shared/validation.
const optionalId = v.id().optional();
const videoFilters = z
  .object({
    placement: z.enum(v.VIDEO_PLACEMENTS).optional(),
    adventureId: v.id('trip').optional(),
    activeOnly: z.boolean().optional(),
  })
  .optional();
const bookingRef = z.object({ bookingId: v.id('booking') }).passthrough();
const receiptStatus = z.enum(['verified', 'rejected'], { error: 'Choose verify or reject.' });
const reportRange = z.enum(['30d', '90d', 'year', 'all'], { error: 'Choose a period.' });
const pageNumber = z.number().int().min(1).max(100_000).optional();
const searchText = z.string().max(100, 'Search is too long.').optional();
const userListArgs = z.object({ role: z.enum(['All', ...v.USER_ROLES]).optional(), q: searchText, page: pageNumber });
const auditFilter = z.object({ category: z.enum(['all', ...v.AUDIT_CATEGORIES]).optional(), q: searchText });
const auditListArgs = auditFilter.extend({ page: pageNumber });
const notificationListArgs = z.object({
  type: z.enum(['all', 'booking', 'advisory', 'payment', 'coordinator', 'support', 'account']).optional(),
  page: pageNumber,
});
const bookingListArgs = z.object({
  tab: z.enum([...data.BOOKING_TABS, 'auto'], { error: 'Choose a tab.' }),
  q: searchText,
  page: pageNumber,
});

// Driver names and numbers are for staff; travelers get the trip without them.
const forViewer = <T extends { drivers?: unknown }>(a: T, s: Session | null): T =>
  isStaff(s) ? a : { ...a, drivers: undefined };

// One booking with what its pages show: the trip (also when it is closed for new bookings, because the
// booking is the viewer's own), its departure, and the emergency hotline.
async function bookingView(s: Session | null, bookingId: string): Promise<BookingView> {
  const { me, booking } = await ownBooking(s, bookingId);
  const [adventure, departure, config] = await Promise.all([
    isStaff(me) ? data.getAdventureById(booking.adventureId) : cached.adventureById(booking.adventureId),
    booking.batchId ? data.getDepartureBatchById(booking.batchId) : null,
    cached.systemConfig(),
  ]);
  return { booking, adventure: adventure ? forViewer(adventure, me) : null, departure, hotline: config.emergencyHotline };
}

// Public reads come from the shared cache (src/backend/data/cached.ts); staff read the database, so they
// always see the latest rows. Writes below call cached.invalidate for the data they change.
const handlers: Record<string, Handler> = {
  // --- Public ---
  getAllAdventures: async (s, [activeOnly = true]) =>
    (isStaff(s) ? await data.getAllAdventures(arg(z.boolean(), activeOnly)) : await cached.activeAdventures()).map((a) =>
      forViewer(a, s)
    ),
  getAdventureById: async (s, [id]) => {
    const advId = arg(v.id('trip'), id);
    const a = isStaff(s) ? await data.getAdventureById(advId) : await cached.adventureById(advId);
    return a && (a.active || isStaff(s)) ? forViewer(a, s) : null;
  },
  getDepartureBatchesByAdventure: async (s, [adventureId]) => {
    const advId = arg(v.id('trip'), adventureId);
    return isStaff(s) ? data.getDepartureBatchesByAdventure(advId) : cached.departuresByAdventure(advId);
  },
  getAllDepartureBatches: async (s) => (isStaff(s) ? data.getAllDepartureBatches() : cached.allDepartures()),
  getDepartureBatchById: async (_s, [id]) => data.getDepartureBatchById(arg(v.id('departure'), id)),
  getAllVideos: async (s, [filters]) => {
    const f = arg(videoFilters, filters ?? undefined);
    return isStaff(s) ? data.getAllVideos(f) : cached.activeVideos(f?.placement, f?.adventureId);
  },
  // Reviews are private feedback: admins read them all, a traveler reads only their own.
  getAllReviews: async (s, [adventureId]) => {
    const me = needUser(s);
    const reviews = await data.getAllReviews(arg(v.id('trip').optional(), adventureId ?? undefined));
    return isAdmin(me) ? reviews : reviews.filter((r) => r.userId === me.id);
  },
  getSystemConfig: async (s) => (isStaff(s) ? data.getSystemConfig() : cached.systemConfig()),

  // --- Signed-in traveler (own data only) ---
  getBookingsByUser: async (s, [userId]) => {
    const uid = arg(v.id('user'), userId);
    selfOrStaff(s, uid);
    return data.getBookingsByUser(uid);
  },
  getBookingById: async (s, [id]) => (await ownBooking(s, arg(v.id('booking'), id))).booking,
  // /my-bookings and /profile in one read (src/backend/data/prisma/myBookings.ts).
  getMyBookingsView: async (s) => data.getMyBookingsView(needUser(s).id),
  // /bookings/[id] and its payment page; prep also gets the waiver.
  getBookingView: async (s, [id]) => bookingView(s, arg(v.id('booking'), id)),
  getBookingPrep: async (s, [id]) => {
    const bookingId = arg(v.id('booking'), id);
    // Read together; the waiver is returned only if bookingView finds the booking is the viewer's.
    const [view, waiver] = await Promise.all([bookingView(s, bookingId), data.getWaiverByBookingId(bookingId)]);
    return { ...view, waiver };
  },
  updateBookingStatus: async (s, [id, status]) => {
    const bookingId = arg(v.id('booking'), id);
    const next = arg(v.bookingStatus, status);
    const { me, booking } = await ownBooking(s, bookingId);
    if (!isStaff(me) && next !== 'cancelled') throw new Denied('Not allowed.');
    if (!isStaff(me) && booking.paymentStatus === 'verified') {
      throw new Denied('Paid bookings are cancelled through support so we can arrange a refund or transfer.');
    }
    const ok = await data.updateBookingStatus(bookingId, next);
    if (ok) cached.invalidate('departures'); // cancelling gives seats back; confirming can take them
    if (ok && isStaff(me)) audit(me, `Set booking ${next}`, 'booking', bookingId, `${booking.adventureTitle} → ${next}`);
    if (ok) await notices.bookingStatusChanged(booking, next, me);
    return ok;
  },
  createPaymentReceipt: async (s, [receipt]) => {
    const { bookingId } = arg(bookingRef, receipt);
    const fields = arg(v.paymentSchema, receipt);
    const { me, booking } = await ownBooking(s, bookingId);
    if (booking.price && fields.amount > booking.price) {
      throw new InvalidInput(`The amount can’t be more than the booking total of ₱${booking.price.toLocaleString()}.`);
    }
    // Same receipt rules as POST /api/bookings/[id]/payment: private storage only (ADR-026).
    const stored = resolveReceiptUpload({ receiptUrl: receipt?.receiptUrl, r2Key: receipt?.r2Key }, me.id);
    if ('error' in stored) throw new InvalidInput(stored.error);
    const created = await data.createPaymentReceipt({
      ...fields,
      referenceNumber: fields.referenceNumber.replace(/\s/g, ''),
      bookingId,
      userId: booking.userId,
      adventureTitle: booking.adventureTitle,
      receiptUrl: stored.receiptUrl,
      r2Key: stored.r2Key,
    });
    cached.invalidate('departures'); // sending a receipt takes the booking's seats (ADR-029)
    await notices.receiptSubmitted(created, me.name);
    return created;
  },
  getPaymentReceiptsByBookingId: async (s, [bookingId]) => {
    const bid = arg(v.id('booking'), bookingId);
    await ownBooking(s, bid);
    return data.getPaymentReceiptsByBookingId(bid);
  },
  getWaiverByBookingId: async (s, [bookingId]) => {
    const bid = arg(v.id('booking'), bookingId);
    await ownBooking(s, bid);
    return data.getWaiverByBookingId(bid);
  },
  submitWaiver: async (s, [waiver]) => {
    const { bookingId } = arg(bookingRef, waiver);
    const fields = arg(v.waiverSchema, waiver);
    const { booking } = await ownBooking(s, bookingId);
    const saved = await data.submitWaiver({
      ...fields,
      bookingId,
      userId: booking.userId,
      medicalConditions: fields.medicalConditions || 'None',
      allergies: fields.allergies || 'None',
    });
    await notices.waiverSigned(booking);
    return saved;
  },
  /** The signed-in user's notifications, one page at a time. */
  listNotifications: async (s, [opts]) => data.listNotifications(needUser(s).id, arg(notificationListArgs, opts ?? {})),
  getAllNotifications: async (s, [userId]) => {
    const me = needUser(s);
    return data.getAllNotifications(isAdmin(me) && !userId ? undefined : me.id);
  },
  markNotificationAsRead: async (s, [id]) => {
    const me = needUser(s);
    const nid = arg(v.id('notification'), id);
    const n = await data.getNotificationById(nid);
    if (!n || n.userId !== me.id) return false;
    return data.markNotificationAsRead(nid);
  },
  markAllNotificationsAsRead: async (s) => data.markAllNotificationsAsRead(needUser(s).id),
  getUnreadNotificationCount: async (s) => data.getUnreadNotificationCount(needUser(s).id),
  updateNotificationPrefs: async (s, [prefs]) =>
    data.updateNotificationPrefs(needUser(s).id, arg(v.notificationPrefsSchema, prefs)),
  createPushSubscription: async (s, [sub]) => data.createPushSubscription(needUser(s).id, arg(v.pushSubscriptionSchema, sub)),
  deletePushSubscription: async (s, [endpoint]) =>
    data.deletePushSubscription(needUser(s).id, arg(z.string().max(1000, 'Invalid push endpoint.'), endpoint)),
  getSavedAdventureIds: async (s) => (s ? data.getSavedAdventureIds(s.id) : []),
  toggleSavedAdventure: async (s, [, adventureId]) => data.toggleSavedAdventure(needUser(s).id, arg(v.id('trip'), adventureId)),
  createReview: async (s, [review]) => {
    const me = needUser(s);
    const r = arg(v.reviewSchema, review);
    // The review must be for the reviewer's own booking.
    const b = await data.getBookingById(r.bookingId);
    if (!b || b.userId !== me.id) throw new Denied('Not allowed.');
    // createReview checks the rest (trip over, one review per booking) and throws messages to show.
    const created = await data.createReview({
      ...r,
      adventureTitle: r.adventureTitle || 'Expedition',
      summitDate: r.summitDate || new Date().toISOString().split('T')[0],
      userId: me.id,
      userName: me.name,
    });
    await notices.reviewPosted(created);
    return created;
  },
  updateUser: async (s, [userId, patch]) => {
    const me = needUser(s);
    const uid = arg(v.id('user'), userId);
    if (me.id !== uid && !isAdmin(me)) throw new Denied('Not allowed.');
    // Passwords change only through /api/auth/password, which checks the current password.
    return data.updateUser(uid, arg(v.profileSchema.omit({ password: true }).partial(), patch));
  },
  getUserStats: async (s, [userId]) => {
    const uid = arg(v.id('user'), userId);
    selfOrStaff(s, uid);
    return data.getUserStats(uid);
  },
  getAllSupportTickets: async (s, [userId]) => {
    const me = needUser(s);
    return data.getAllSupportTickets(isStaff(me) ? arg(optionalId, userId ?? undefined) : me.id);
  },
  createSupportTicket: async (s, [ticket]) => {
    const me = needUser(s);
    const t = arg(v.supportTicketSchema, ticket);
    if (t.bookingId) await ownBooking(s, t.bookingId);
    const created = await data.createSupportTicket({ ...t, bookingId: t.bookingId || undefined, userId: me.id, userName: me.name, userEmail: me.email });
    await notices.supportTicketCreated(created);
    return created;
  },
  getAllAnnouncements: async (s) => {
    needUser(s);
    return data.getAllAnnouncements();
  },

  // --- Staff (admin or coordinator) ---
  getAllBookings: async (s) => {
    needStaff(s);
    return data.getAllBookings();
  },
  getAllWaivers: async (s) => {
    needStaff(s);
    return data.getAllWaivers();
  },
  getDepartureManifest: async (s, [batchId]) => {
    needStaff(s);
    return data.getDepartureManifest(arg(v.id('departure'), batchId));
  },
  toggleBookingCheckIn: async (s, [id, checkedIn]) => {
    const me = needStaff(s);
    const bookingId = arg(v.id('booking'), id);
    const on = arg(z.boolean({ error: 'Choose checked in or not.' }), checkedIn);
    const ok = await data.toggleBookingCheckIn(bookingId, on);
    if (ok) audit(me, on ? 'Checked in joiner' : 'Undid check-in', 'booking', bookingId, '');
    return ok;
  },
  createAnnouncement: async (s, [title, content, targetRole, priority]) => {
    const me = needStaff(s);
    const a = arg(v.announcementSchema, { title, content, targetRole, priority });
    const created = await data.createAnnouncement(a.title, a.content, a.targetRole, a.priority, me.id);
    audit(me, 'Published advisory', 'adventure', created.id, a.title);
    await notices.announcementPublished(created);
    return created;
  },
  getAllUsers: async (s) => {
    needStaff(s);
    return data.getAllUsers();
  },
  getStaffOptions: async (s) => {
    needStaff(s);
    return data.getStaffOptions();
  },

  // --- Admin ---
  getUserById: async (s, [id]) => {
    const uid = arg(v.id('user'), id);
    selfOrStaff(s, uid);
    return data.getUserById(uid);
  },
  updateUserRole: async (s, [id, role]) => {
    const me = needAdmin(s);
    const uid = arg(v.id('user'), id);
    const next = arg(v.userRole, role);
    if (uid === me.id) throw new Denied('You cannot change your own role.');
    const ok = await data.updateUserRole(uid, next as UserRole);
    if (ok) {
      forgetAuthState(uid); // The new role applies on the user's next request.
      audit(me, 'Changed user role', 'user', uid, `Role → ${next}`);
      await notices.roleChanged(uid, next);
    }
    return ok;
  },
  createAdventure: async (s, [adv]) => {
    const me = needAdmin(s);
    const input = arg(v.adventureSchema, adv);
    arg(v.publishCheckSchema, input); // an open trip needs its packing & assembly details; a draft doesn't
    const a = await data.createAdventure(input as any, me.id);
    cached.invalidate('adventures');
    audit(me, 'Created adventure', 'adventure', a.id, a.title);
    return a;
  },
  updateAdventure: async (s, [id, patch]) => {
    const me = needAdmin(s);
    const advId = arg(v.id('trip'), id);
    const changes = arg(v.adventureUpdateSchema, patch);
    // Publishing, or changing the packing & assembly details, is checked against the whole trip.
    if (['active', 'requirements', 'pickupPoints', 'jumpOff'].some((k) => k in changes)) {
      const current = await data.getAdventureById(advId);
      if (current) arg(v.publishCheckSchema, { ...current, ...changes });
    }
    const a = await data.updateAdventure(advId, changes as any);
    if (a) cached.invalidate('adventures');
    if (a) audit(me, 'Updated adventure', 'adventure', advId, a.title);
    return a;
  },
  deleteAdventure: async (s, [id]) => {
    const me = needAdmin(s);
    const advId = arg(v.id('trip'), id);
    const ok = await data.deleteAdventure(advId);
    if (ok) cached.invalidate('adventures');
    if (ok) audit(me, 'Deleted adventure', 'adventure', advId, '');
    return ok;
  },
  deleteAnnouncement: async (s, [id]) => {
    needAdmin(s);
    return data.deleteAnnouncement(arg(v.id('announcement'), id));
  },
  getAllPaymentReceipts: async (s) => {
    needAdmin(s);
    return data.getAllPaymentReceipts();
  },
  getPaymentReceiptById: async (s, [id]) => {
    needAdmin(s);
    return data.getPaymentReceiptById(arg(v.id('receipt'), id));
  },
  updatePaymentReceiptStatus: async (s, [id, status, reason]) => {
    const me = needAdmin(s);
    const receiptId = arg(v.id('receipt'), id);
    const next = arg(receiptStatus, status);
    const why = arg(v.rejectionReason, reason ?? undefined);
    const r = await data.updatePaymentReceiptStatus(receiptId, next, why);
    if (r) cached.invalidate('departures'); // approving can take seats; rejecting gives them back
    if (r) {
      audit(me, next === 'verified' ? 'Verified payment' : 'Rejected payment', 'payment', receiptId,
        `${r.adventureTitle} ₱${r.amount.toLocaleString()}${r.referenceNumber ? ` ref ${r.referenceNumber}` : ''}${why ? `: ${why}` : ''}`);
      await notices.paymentReviewed(r);
    }
    return r;
  },
  createDepartureBatch: async (s, [batch]) => {
    const me = needAdmin(s);
    const b = await data.createDepartureBatch(arg(v.departureSchema, batch) as any);
    cached.invalidate('departures');
    audit(me, 'Scheduled departure', 'schedule', b.id, `${b.adventureTitle} ${b.departureDate}`);
    return b;
  },
  updateDepartureBatch: async (s, [id, patch]) => {
    const me = needAdmin(s);
    const batchId = arg(v.id('departure'), id);
    const changes = arg(v.departureUpdateSchema, patch) as any;
    const before = await data.getDepartureBatchById(batchId);
    const updated = await data.updateDepartureBatch(batchId, changes);
    if (updated) cached.invalidate('departures');
    if (before && updated) {
      audit(me, 'Updated departure', 'schedule', batchId, `${updated.adventureTitle} ${updated.departureDate} (${updated.status})`);
      await notices.departureChanged(before, updated);
    }
    return updated;
  },
  deleteDepartureBatch: async (s, [id]) => {
    const me = needAdmin(s);
    const batchId = arg(v.id('departure'), id);
    const ok = await data.deleteDepartureBatch(batchId);
    if (ok) cached.invalidate('departures');
    if (ok) audit(me, 'Deleted departure', 'schedule', batchId, '');
    return ok;
  },
  // One small answer per page instead of whole tables (src/backend/data/prisma/reports.ts).
  getDashboardSummary: async (s) => {
    needAdmin(s);
    return data.getDashboardSummary();
  },
  getReportsSummary: async (s, [range]) => {
    needAdmin(s);
    return data.getReportsSummary(arg(reportRange, range ?? 'all'));
  },
  exportBookingsCsv: async (s, [range]) => {
    needAdmin(s);
    return data.exportBookingsCsv(arg(reportRange, range ?? 'all'));
  },
  // /admin/bookings: one page with the tab counts, and the booking dialog (src/backend/data/prisma/bookingList.ts).
  listBookings: async (s, [opts]) => {
    needAdmin(s);
    return data.listBookings(arg(bookingListArgs, opts ?? { tab: 'auto' }));
  },
  getBookingDetail: async (s, [id]) => {
    needAdmin(s);
    return data.getBookingDetail(arg(v.id('booking'), id));
  },
  getAdventureAdminView: async (s, [id]) => {
    needAdmin(s);
    return data.getAdventureAdminView(arg(v.id('trip'), id));
  },
  // The trip picker of /admin/videos: id and title only.
  getAdventureOptions: async (s) => {
    needAdmin(s);
    return data.getAdventureOptions();
  },
  listUsers: async (s, [opts]) => {
    needAdmin(s);
    return data.listUsers(arg(userListArgs, opts ?? {}));
  },
  listAuditLogs: async (s, [opts]) => {
    needAdmin(s);
    return data.listAuditLogs(arg(auditListArgs, opts ?? {}));
  },
  exportAuditLogsCsv: async (s, [opts]) => {
    needAdmin(s);
    return data.exportAuditLogsCsv(arg(auditFilter, opts ?? {}));
  },
  getAllAuditLogs: async (s) => {
    needAdmin(s);
    return data.getAllAuditLogs();
  },
  updateSystemConfig: async (s, [patch]) => {
    const me = needAdmin(s);
    const updated = await data.updateSystemConfig(arg(v.systemConfigSchema, patch) as any);
    cached.invalidate('config');
    // Logged here, not by the page, so the entry cannot be skipped or made up.
    audit(me, 'Updated Platform Configuration', 'settings', 'system-config',
      `Updated payment rails, hotline (${updated.emergencyHotline}), and deposit percentage (${updated.depositPercentage}%).`);
    return updated;
  },
  resolveSupportTicket: async (s, [id]) => {
    needStaff(s);
    const ticketId = arg(v.id('ticket'), id);
    const ok = await data.resolveSupportTicket(ticketId);
    if (ok) await notices.supportTicketResolved(ticketId);
    return ok;
  },
  createVideo: async (s, [video]) => {
    needAdmin(s);
    const created = await data.createVideo(arg(v.videoSchema, video) as any);
    cached.invalidate('videos');
    return created;
  },
  updateVideo: async (s, [id, patch]) => {
    needAdmin(s);
    const updated = await data.updateVideo(arg(v.id('video'), id), arg(v.videoUpdateSchema, patch) as any);
    if (updated) cached.invalidate('videos');
    return updated;
  },
  deleteVideo: async (s, [id]) => {
    needAdmin(s);
    const deleted = await data.deleteVideo(arg(v.id('video'), id));
    if (deleted) cached.invalidate('videos');
    return deleted;
  },
};

export async function POST(req: NextRequest) {
  let fn = '';
  try {
    const body = await req.json();
    fn = String(body?.fn || '');
    const args = Array.isArray(body?.args) ? body.args : [];
    const handler = Object.prototype.hasOwnProperty.call(handlers, fn) ? handlers[fn] : undefined;
    if (!handler) return NextResponse.json({ error: 'Unknown action.' }, { status: 404 });

    const session = await getSession(req);
    if (isWrite(fn)) {
      const who = session ? `u:${session.id}` : `ip:${clientIp(req)}`;
      const limited = await tooMany(
        [{ key: `rpc-write:${who}`, limit: 60, windowSec: MINUTE }],
        'You’re doing that too fast. Wait a minute and try again.'
      );
      if (limited) return limited;
    }
    const result = await handler(session, args);
    return NextResponse.json({ result: result ?? null }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: any) {
    if (err instanceof Denied) {
      return NextResponse.json({ error: err.message }, { status: err.message.startsWith('Log in') ? 401 : 403 });
    }
    if (err instanceof InvalidInput) {
      return NextResponse.json({ error: err.message, fields: err.fields }, { status: 400 });
    }
    // Messages thrown on purpose in src/backend/data/index.ts (sold out, closed departure) are safe to show.
    const isDbError = String(err?.name || '').startsWith('Prisma');
    const message = !isDbError && typeof err?.message === 'string' ? err.message : 'Something went wrong. Try again.';
    console.error(`rpc ${fn} failed:`, err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
