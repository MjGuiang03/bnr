// Browser-side data helpers. Each call goes to /api/rpc, which checks the session
// and runs the matching function in src/backend/data/index.ts against Postgres.
// Server code (API routes) must import from '@/backend/data' instead.

import type {
  Adventure,
  User,
  Booking,
  Announcement,
  UserRole,
  PaymentReceipt,
  DepartureBatch,
  PaymentReceiptStatus,
  Notification,
  NotificationPrefs,
  PushSubscriptionInput,
  BookingWaiver,
  Review,
  AuditLog,
  SystemConfig,
  SupportTicket,
  VideoItem,
  DashboardSummary,
  ReportRange,
  ReportsSummary,
  BookingTab,
  BookingList,
  BookingDetail,
  UserFilter,
  UserList,
  AuditFilter,
  AuditLogList,
  NotificationFilter,
  NotificationList,
  StaffOption,
  AdventureOption,
  AdventureAdminView,
  DepartureManifest,
  MyBookingsView,
  BookingView,
  BookingPrep,
} from '@/shared/types';
import { SLOW_MESSAGE } from '@/frontend/lib/friendlyError';

export class RpcError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/**
 * How long a read (get… or list…) may take before it gives up. On a stalled connection the page then
 * shows an error with a retry button instead of a spinner that never stops, and SWR retries it.
 * Writes have no limit: a write that is cut off may still have been saved on the server, and a large
 * receipt upload can take minutes on a slow phone connection.
 */
export const READ_TIMEOUT_MS = 20_000;

const isTimeout = (err: unknown) => err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError');
const tooSlow = () => new RpcError(SLOW_MESSAGE, 408);

/** An AbortSignal that fires after `ms`, or undefined in a browser too old to make one. */
export const timeoutSignal = (ms: number) =>
  typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(ms) : undefined;

export async function rpc<T>(fn: string, ...args: unknown[]): Promise<T> {
  const read = /^(get|list)/.test(fn);
  let res: Response;
  try {
    res = await fetch('/api/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ fn, args }),
      signal: read ? timeoutSignal(READ_TIMEOUT_MS) : undefined,
    });
  } catch (err) {
    if (isTimeout(err)) throw tooSlow();
    throw err;
  }
  let body: any = null;
  try {
    body = await res.json();
  } catch (err) {
    // The limit can also run out while the answer is still arriving.
    if (isTimeout(err)) throw tooSlow();
    /* empty or non-JSON body */
  }
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') {
      // Session expired or missing: drop the cached profile so the UI shows the signed-out state.
      setCurrentUser(null);
    }
    throw new RpcError(body?.error || 'Something went wrong. Try again.', res.status);
  }
  return body?.result as T;
}

// --- Adventures ---
export const getAllAdventures = (activeOnly: boolean = true) => rpc<Adventure[]>('getAllAdventures', activeOnly);
export const getAdventureById = (id: string) => rpc<Adventure | null>('getAdventureById', id);
export const createAdventure = (adventure: Omit<Adventure, 'id' | 'createdAt' | 'updatedAt'> | Adventure, _userId?: string) =>
  rpc<Adventure>('createAdventure', adventure);
export const updateAdventure = (id: string, updates: Partial<Adventure>) => rpc<Adventure | null>('updateAdventure', id, updates);
export const deleteAdventure = (id: string) => rpc<boolean>('deleteAdventure', id);
/** Admin: /admin/adventures/[id] in one read (trip, departures, bookings with contacts). */
export const getAdventureAdminView = (id: string) => rpc<AdventureAdminView>('getAdventureAdminView', id);
/** Admin: every trip that is not deleted (id, title) for the trip pickers. */
export const getAdventureOptions = () => rpc<AdventureOption[]>('getAdventureOptions');

// --- Users ---
/** Staff: admins and coordinators (id, name, role) for the trip leader pickers. */
export const getStaffOptions = () => rpc<StaffOption[]>('getStaffOptions');
/** Admin: one page of /admin/users with the count of each role. */
export const listUsers = (opts: { role?: UserFilter; q?: string; page?: number }) => rpc<UserList>('listUsers', opts);
export const getUserById = (id: string) => rpc<User | null>('getUserById', id);
export async function updateUser(userId: string, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
  const user = await rpc<User | null>('updateUser', userId, data);
  const current = getCurrentUser();
  if (user && current && current.id === userId) setCurrentUser({ ...current, ...user });
  return user;
}
export const updateUserRole = (userId: string, role: UserRole) => rpc<boolean>('updateUserRole', userId, role);

// --- Bookings (created through POST /api/bookings) ---
export const getBookingById = (id: string) => rpc<Booking | null>('getBookingById', id);
/** /my-bookings and /profile in one read: own bookings and reviews, booked trips, departures of unpaid bookings. */
export const getMyBookingsView = () => rpc<MyBookingsView>('getMyBookingsView');
/** /bookings/[id] and its payment page in one read: booking, trip, departure, hotline. */
export const getBookingView = (id: string) => rpc<BookingView>('getBookingView', id);
/** /bookings/[id]/prep in one read: the booking view and the waiver. */
export const getBookingPrep = (id: string) => rpc<BookingPrep>('getBookingPrep', id);
export const getBookingsByUser = (userId: string) => rpc<Booking[]>('getBookingsByUser', userId);
export const updateBookingStatus = (id: string, status: 'confirmed' | 'pending' | 'completed' | 'cancelled') =>
  rpc<boolean>('updateBookingStatus', id, status);
/** Admin: one page of /admin/bookings with the tab counts. tab 'auto' opens "To review" while receipts wait. */
export const listBookings = (opts: { tab: BookingTab | 'auto'; q?: string; page?: number }) => rpc<BookingList>('listBookings', opts);
/** Admin: the booking dialog (booking, joiner, receipts without images, paid, deposit percent). */
export const getBookingDetail = (id: string) => rpc<BookingDetail | null>('getBookingDetail', id);

// --- Announcements ---
export const createAnnouncement = (
  title: string,
  content: string,
  targetRole: 'all' | 'users' | 'coordinators' | 'admins',
  priority: 'low' | 'medium' | 'high'
) => rpc<Announcement>('createAnnouncement', title, content, targetRole, priority);
export const getAllAnnouncements = () => rpc<Announcement[]>('getAllAnnouncements');
export const deleteAnnouncement = (id: string) => rpc<boolean>('deleteAnnouncement', id);

// --- Signed-in profile cache (display only; the server trusts the httpOnly cookie) ---
export const PROFILE_KEY = 'bnr-current-user';
/** Fired on window with the new profile (or null) whenever it changes; src/frontend/data/swr.tsx listens. */
export const SESSION_EVENT = 'bnr:session';
export function setCurrentUser(user: User | null): void {
  if (typeof window === 'undefined') return;
  const raw = user ? JSON.stringify(user) : null;
  if (raw === localStorage.getItem(PROFILE_KEY)) return; // unchanged: no events, no re-renders
  if (raw) localStorage.setItem(PROFILE_KEY, raw);
  else {
    localStorage.removeItem(PROFILE_KEY);
    sessionStorage.removeItem('user');
  }
  window.dispatchEvent(new Event('storage'));
  // Signing out clears every cached page so the next person on this device sees none of it.
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: user }));
}
export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}
/** Ends the session on the server and clears the cached profile. */
/** Stops push notifications for the signed-in user on this device. Best effort, at most 3 seconds. */
async function stopPushOnThisDevice(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const work = (async () => {
    const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
    if (!sub) return;
    await rpc('deletePushSubscription', sub.endpoint).catch(() => {});
    await sub.unsubscribe();
  })().catch(() => {});
  await Promise.race([work, new Promise((r) => setTimeout(r, 3000))]);
}

export async function logout(): Promise<void> {
  try {
    // While the session still exists, so the server can remove this device.
    await stopPushOnThisDevice();
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } finally {
    setCurrentUser(null);
  }
}

// --- Stats ---
export const getUserStats = (userId: string) =>
  rpc<{ totalBookings: number; completedTrips: number }>('getUserStats', userId);

// --- Payments ---
export const getPaymentReceiptById = (id: string) => rpc<PaymentReceipt | null>('getPaymentReceiptById', id);
export const getPaymentReceiptsByBookingId = (bookingId: string) =>
  rpc<PaymentReceipt[]>('getPaymentReceiptsByBookingId', bookingId);
export const createPaymentReceipt = (
  receipt: Omit<PaymentReceipt, 'id' | 'status' | 'submittedAt'> & { status?: PaymentReceiptStatus; r2Key?: string }
) => rpc<PaymentReceipt>('createPaymentReceipt', receipt);
export const updatePaymentReceiptStatus = (id: string, status: PaymentReceiptStatus, rejectionReason?: string) =>
  rpc<PaymentReceipt | null>('updatePaymentReceiptStatus', id, status, rejectionReason);

// --- Departure batches ---
export const getAllDepartureBatches = () => rpc<DepartureBatch[]>('getAllDepartureBatches');
export const getDepartureBatchById = (id: string) => rpc<DepartureBatch | null>('getDepartureBatchById', id);
export const getDepartureBatchesByAdventure = (adventureId: string) =>
  rpc<DepartureBatch[]>('getDepartureBatchesByAdventure', adventureId);
export const createDepartureBatch = (batch: Omit<DepartureBatch, 'id' | 'bookedSlots' | 'createdAt' | 'updatedAt'>) =>
  rpc<DepartureBatch>('createDepartureBatch', batch);
export const updateDepartureBatch = (id: string, updates: Partial<DepartureBatch>) =>
  rpc<DepartureBatch | null>('updateDepartureBatch', id, updates);
export const deleteDepartureBatch = (id: string) => rpc<boolean>('deleteDepartureBatch', id);
/** Staff: the joiner list of one departure (bookings with the waiver fields the list shows). */
export const getDepartureManifest = (batchId: string) => rpc<DepartureManifest>('getDepartureManifest', batchId);

// --- Notifications ---
export const markNotificationAsRead = (id: string) => rpc<boolean>('markNotificationAsRead', id);
/** The signed-in user's notifications, one page at a time, with the count of each type and of unread ones. */
export const listNotifications = (opts: { type?: NotificationFilter; page?: number }) => rpc<NotificationList>('listNotifications', opts);
// The server marks the session user's notifications; the id is not needed.
export const markAllNotificationsAsRead = (_userId?: string) => rpc<boolean>('markAllNotificationsAsRead');
// The server uses the session's user; the id is for browser-storage mode.
export const getUnreadNotificationCount = (_userId?: string) => rpc<number>('getUnreadNotificationCount');
export const updateNotificationPrefs = (_userId: string, prefs: NotificationPrefs) => rpc<User | null>('updateNotificationPrefs', prefs);
export const createPushSubscription = (sub: PushSubscriptionInput) => rpc<boolean>('createPushSubscription', sub);
export const deletePushSubscription = (endpoint: string) => rpc<boolean>('deletePushSubscription', endpoint);

// --- Waivers & check-in ---
export const getWaiverByBookingId = (bookingId: string) => rpc<BookingWaiver | null>('getWaiverByBookingId', bookingId);
export const submitWaiver = (waiver: Omit<BookingWaiver, 'id' | 'signedAt'>) => rpc<BookingWaiver>('submitWaiver', waiver);
export const toggleBookingCheckIn = (bookingId: string, checkedIn: boolean) =>
  rpc<boolean>('toggleBookingCheckIn', bookingId, checkedIn);

// --- Saved trails ---
export const getSavedAdventureIds = (userId: string) => rpc<string[]>('getSavedAdventureIds', userId);
export const toggleSavedAdventure = (userId: string, adventureId: string) =>
  rpc<string[]>('toggleSavedAdventure', userId, adventureId);

// --- Reviews ---
export const getAllReviews = (adventureId?: string) => rpc<Review[]>('getAllReviews', adventureId);
export const createReview = (review: Omit<Review, 'id' | 'createdAt'>) => rpc<Review>('createReview', review);

// --- Admin dashboard and reports ---
export const getDashboardSummary = () => rpc<DashboardSummary>('getDashboardSummary');
export const getReportsSummary = (range: ReportRange) => rpc<ReportsSummary>('getReportsSummary', range);
/** CSV text of the bookings made in the period. */
export const exportBookingsCsv = (range: ReportRange) => rpc<string>('exportBookingsCsv', range);

// --- Audit logs ---
/** Admin: one page of the audit log, newest first. */
export const listAuditLogs = (opts: { category?: AuditFilter; q?: string; page?: number }) => rpc<AuditLogList>('listAuditLogs', opts);
/** Admin: the matching audit entries as CSV (at most 10,000, newest first). */
export const exportAuditLogsCsv = (opts: { category?: AuditFilter; q?: string }) => rpc<string>('exportAuditLogsCsv', opts);

// --- System config ---
export const getSystemConfig = () => rpc<SystemConfig>('getSystemConfig');
export const updateSystemConfig = (updates: Partial<SystemConfig>) => rpc<SystemConfig>('updateSystemConfig', updates);

// --- Support ---
export const getAllSupportTickets = (userId?: string) => rpc<SupportTicket[]>('getAllSupportTickets', userId);
export const createSupportTicket = (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) =>
  rpc<SupportTicket>('createSupportTicket', ticket);
export const resolveSupportTicket = (id: string) => rpc<boolean>('resolveSupportTicket', id);

// --- Videos ---
export const getAllVideos = (filters?: { placement?: 'landing' | 'adventure'; adventureId?: string; activeOnly?: boolean }) =>
  rpc<VideoItem[]>('getAllVideos', filters);
export const createVideo = (video: Omit<VideoItem, 'id' | 'createdAt' | 'updatedAt'>) => rpc<VideoItem>('createVideo', video);
export const updateVideo = (id: string, updates: Partial<VideoItem>) => rpc<VideoItem | null>('updateVideo', id, updates);
export const deleteVideo = (id: string) => rpc<VideoItem | null>('deleteVideo', id);
