// Shapes of the composite reads that pages get from /api/rpc. Each carries only the fields its page
// shows, so a page makes one small request instead of loading whole tables.
import type { Adventure, Announcement, AuditLog, Booking, BookingWaiver, DepartureBatch, Notification, NotificationType, PaymentReceipt, Review, User, UserRole } from './index';
import type { MonthRevenue } from '@/shared/lib/revenue';

/** One page of a server-paged list (ADR-034). `counts` holds the totals for the tabs or filters. */
export interface Paged<T, C extends string = string> {
  rows: T[];
  /** Rows that match the current filter and search, on all pages. */
  total: number;
  page: number;
  pageSize: number;
  counts: Record<C, number>;
}

/** /admin: everything the dashboard shows, worked out on the server. */
export interface DashboardSummary {
  /** Today in the Philippines (YYYY-MM-DD). Date labels count days from it. */
  today: string;
  revenue: {
    /** Paid revenue from the 1st of this month to today. */
    monthToDate: number;
    /** Percent against the same days of last month; null when last month had none. */
    change: number | null;
    dayOfMonth: number;
    allTime: number;
    /** Paid bookings without a price, left out of the sums. */
    unpriced: number;
  };
  bookings: { total: number; paid: number; completed: number; confirmed: number; pending: number; cancelled: number };
  trips: { total: number; active: number; preview: Pick<Adventure, 'id' | 'title' | 'location' | 'imageUrl' | 'active'>[] };
  users: { total: number; explorers: number; coordinators: number };
  attention: {
    slipsToReview: number;
    oldestSlipAt: string | null;
    departuresThisWeek: number;
    nextDepartureTitle: string | null;
    /** Confirmed bookings leaving within 14 days without a signed waiver. */
    missingWaivers: number;
    /** The same, leaving within 3 days. */
    missingWaiversSoon: number;
  };
  /** The next 8 departures that are not cancelled or finished. */
  upcomingDepartures: Pick<DepartureBatch, 'id' | 'adventureTitle' | 'departureDate' | 'bookedSlots' | 'maxCapacity'>[];
  recentBookings: Pick<Booking, 'id' | 'adventureTitle' | 'participantNames' | 'participantCount' | 'date' | 'status'>[];
  announcements: Pick<Announcement, 'id' | 'title' | 'content'>[];
}

export type ReportRange = '30d' | '90d' | 'year' | 'all';

/** /admin/reports for one period, by when the bookings were made. */
export interface ReportsSummary {
  range: ReportRange;
  revenue: number;
  unpriced: number;
  /** Percent against the period before; null for all time or when that period had none. */
  change: number | null;
  paidCount: number;
  /** All bookings made in the period, paid or not. */
  madeCount: number;
  joiners: number;
  avgValue: number;
  paidRate: number | null;
  /** 6 months (30 and 90 days) or 12 (1 year, all time), ending with this month. */
  months: MonthRevenue[];
  routes: {
    id: string;
    title: string;
    category: string;
    price: number;
    bookings: number;
    pax: number;
    revenue: number;
    /** Booked seats over capacity of the trip's departures that are not cancelled; null without departures. */
    occupancy: number | null;
  }[];
  /** [category, revenue], largest first. */
  categories: [string, number][];
  coordinators: { id: string; name: string; led: number; upcoming: number; guided: number }[];
}

/** Tabs of /admin/bookings. */
export type BookingTab = 'review' | 'unpaid' | 'confirmed' | 'cancelled' | 'all';

/** One row of /admin/bookings. */
export interface BookingListRow
  extends Pick<Booking, 'id' | 'userId' | 'adventureTitle' | 'participantCount' | 'price' | 'date' | 'status' | 'paymentStatus' | 'createdAt'> {
  /** The first joiner's name, shown when the account has no name. */
  leadName?: string;
  joinerName?: string;
  joinerEmail?: string;
  /** Sum of the booking's verified receipts. */
  paid: number;
}

export interface BookingList extends Paged<BookingListRow, BookingTab> {
  /** The tab of these rows: the one asked for, or for 'auto' "review" while receipts wait, else "all". */
  tab: BookingTab;
  /** Sum of all verified receipts. */
  revenue: number;
}

/** The booking dialog of /admin/bookings. */
export interface BookingDetail {
  booking: Booking;
  joiner: Pick<User, 'name' | 'email' | 'phone' | 'emergencyContact' | 'createdAt'> | null;
  /** Newest first. receiptUrl opens the image through /api/media/receipt. */
  receipts: PaymentReceipt[];
  paid: number;
  depositPercentage: number;
}

/** Role filter of /admin/users. */
export type UserFilter = 'All' | `${UserRole}`;
export type UserListRow = Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>;
/** One page of /admin/users; counts hold every role and 'All'. */
export type UserList = Paged<UserListRow, UserFilter>;

/** Category filter of /admin/audit-logs. */
export type AuditFilter = 'all' | AuditLog['category'];
export type AuditLogList = Paged<AuditLog, never>;

/** Type filter of the notification list. */
export type NotificationFilter = 'all' | NotificationType;
/** One page of the signed-in user's notifications; counts hold each type and 'all'. */
export interface NotificationList extends Paged<Notification, NotificationFilter> {
  unread: number;
}

/** Someone who can lead a trip or a departure: an admin or a coordinator. */
export type StaffOption = Pick<User, 'id' | 'name' | 'role'>;

/** A trip in a picker (/admin/videos): every trip that is not deleted, closed ones too. */
export type AdventureOption = Pick<Adventure, 'id' | 'title'>;

/** One booking on the joiner lists of /admin/adventures/[id]. */
export interface TripBookingRow
  extends Pick<Booking, 'id' | 'batchId' | 'status' | 'paymentStatus' | 'participantCount' | 'participantNames' | 'waiverSigned' | 'checkedIn'> {
  joiner: Pick<User, 'name' | 'email' | 'phone' | 'emergencyContact'> | null;
}

/** /admin/adventures/[id]: the trip, its departures (earliest first) and its bookings that are not cancelled. */
export interface AdventureAdminView {
  adventure: Adventure | null;
  departures: DepartureBatch[];
  bookings: TripBookingRow[];
}

/** One booking on a departure's joiner list (/admin/coordinators). Only the lead's waiver fields that the list shows. */
export interface ManifestBooking extends Pick<Booking, 'id' | 'participantNames' | 'checkedIn'> {
  waiver: Pick<BookingWaiver, 'emergencyContactName' | 'emergencyContactPhone' | 'relationship' | 'medicalConditions'> | null;
}

/** The joiner list of one departure: its bookings that are not cancelled, newest first. */
export interface DepartureManifest {
  bookings: ManifestBooking[];
}

/** A booked trip as /my-bookings shows it. Closed and deleted trips too: the booking is the traveler's own. */
export type BookedTrip = Pick<Adventure, 'id' | 'imageUrl' | 'location'>;

/** The seats of a departure, for an unpaid booking that holds none yet (ADR-029). */
export type DepartureSeats = Pick<DepartureBatch, 'id' | 'maxCapacity' | 'bookedSlots' | 'status'>;

/** /my-bookings and /profile in one read: the traveler's own bookings (newest first) and reviews, the booked trips, and the departures of unpaid bookings. */
export interface MyBookingsView {
  bookings: Booking[];
  reviews: Review[];
  trips: BookedTrip[];
  departures: DepartureSeats[];
}

/** /bookings/[id] and its payment page in one read. */
export interface BookingView {
  booking: Booking;
  /** The booked trip, also when it is closed for new bookings. Driver details are for staff only. */
  adventure: Adventure | null;
  departure: DepartureBatch | null;
  /** The 24/7 emergency hotline from Admin → Settings. */
  hotline: string;
}

/** /bookings/[id]/prep: the booking view and the safety waiver, if one is signed. */
export interface BookingPrep extends BookingView {
  waiver: BookingWaiver | null;
}
