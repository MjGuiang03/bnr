// Core types for BNR Adventure Booking

export enum UserRole {
  USER = 'USER',
  COORDINATOR = 'COORDINATOR',
  ADMIN = 'ADMIN'
}

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string;
  phone?: string;
  emergencyContact?: string;
  role: UserRole;
  avatar?: string;
  emailVerified?: string;
  savedAdventureIds?: string[];
  /** Settings > Notifications. Missing means on. */
  emailNotifications?: boolean;
  bookingUpdates?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A driver assigned to a trip. Staff only: never sent to travelers. */
export interface TripDriver {
  name: string;
  phone: string;
  vehicle?: string; // e.g. "White van, ABC 1234"
}

/** Where joiners can meet the group. Shown to travelers on the trip and their booking. */
export interface PickupPoint {
  place: string;
  time?: string; // e.g. "4:00 AM"
  notes?: string;
}

/** Where the hike starts (the trailhead). Shown to joiners in their booking. Empty until the admin sets it. */
export interface JumpOff {
  place?: string; // e.g. "DENR Ranger Station, Brgy. Bashoy, Kabayan"
  time?: string; // e.g. "6:00 AM"
  notes?: string;
}

export interface Adventure {
  id: string;
  title: string;
  description: string;
  imageUrl: string; // cover photo
  images?: string[]; // extra gallery photos, shown after the cover
  videoUrl?: string; // one highlight video (e.g. drone footage)
  category: string;
  price: number;
  duration: number;
  durationLabel?: string; // admin-written, e.g. "4–6 hrs" or "2D/1N"
  maxParticipants: number;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  location: string;
  includes?: string[];
  requirements?: string[];
  drivers?: TripDriver[];
  pickupPoints?: PickupPoint[];
  jumpOff?: JumpOff;
  featured?: boolean;
  active: boolean;
  coordinatorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  adventureId: string;
  adventureTitle: string;
  participantNames: string[];
  participantCount: number;
  price?: number;
  date: string;
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled';
  paymentStatus?: 'unpaid' | 'payment_submitted' | 'verified' | 'rejected';
  batchId?: string;
  checkedIn?: boolean;
  waiverSigned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'gcash' | 'maya' | 'bdo' | 'bpi' | 'bank_transfer';
export type PaymentReceiptStatus = 'submitted' | 'verified' | 'rejected';

export interface PaymentReceipt {
  id: string;
  bookingId: string;
  userId: string;
  adventureTitle: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber: string;
  receiptUrl: string;
  notes?: string;
  status: PaymentReceiptStatus;
  rejectionReason?: string;
  submittedAt: string;
  verifiedAt?: string;
}

export interface DepartureBatch {
  id: string;
  adventureId: string;
  adventureTitle: string;
  departureDate: string;
  returnDate: string;
  coordinatorId: string;
  coordinatorName: string;
  maxCapacity: number;
  bookedSlots: number;
  price: number;
  status: 'open' | 'almost_full' | 'sold_out' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  coordinatorId: string;
  targetRole: 'all' | 'users' | 'coordinators' | 'admins';
  priority: 'low' | 'medium' | 'high';
  startDate: string;
  endDate: string;
  createdAt: string;
  isRead: boolean;
}

export type NotificationType = 'booking' | 'advisory' | 'payment' | 'coordinator' | 'support' | 'account';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  linkUrl?: string;
  announcementId?: string;
  createdAt: string;
}

/** Settings > Notifications. */
export interface NotificationPrefs {
  emailNotifications?: boolean;
  bookingUpdates?: boolean;
}

/** A browser push subscription, as PushSubscription.toJSON() gives it. */
export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface BookingWaiver {
  id: string;
  bookingId: string;
  userId: string;
  participantName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  relationship: string;
  medicalConditions?: string;
  allergies?: string;
  signedAt: string;
}

export interface Review {
  id: string;
  bookingId?: string;
  adventureId: string;
  adventureTitle: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  summitDate: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  category: 'booking' | 'payment' | 'schedule' | 'user' | 'adventure' | 'settings';
  targetId: string;
  details: string;
  timestamp: string;
}

export interface SystemConfig {
  organizationName: string;
  tagline: string;
  supportEmail: string;
  emergencyHotline: string;
  gcashName: string;
  gcashNumber: string;
  mayaName: string;
  mayaNumber: string;
  bdoAccountName: string;
  bdoAccountNumber: string;
  bpiAccountName: string;
  bpiAccountNumber: string;
  // QR images shown on the payment page; empty shows a placeholder box.
  gcashQrUrl?: string;
  mayaQrUrl?: string;
  bdoQrUrl?: string;
  bpiQrUrl?: string;
  // Channels joiners can pay with. Missing means GCash only.
  enabledPaymentMethods?: PaymentMethod[];
  depositPercentage: number;
  cancellationPolicy: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  bookingId?: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface VideoItem {
  id: string;
  title: string;
  videoUrl: string;
  r2Key?: string;
  placement: 'landing' | 'adventure';
  adventureId?: string;
  adventureTitle?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
// What joiners see: the admin's text, or hours for older trips without one.
export const durationText = (a: Pick<Adventure, 'duration' | 'durationLabel'>) =>
  a.durationLabel?.trim() || `${Math.round(a.duration / 60)} hrs`;

export * from './views';
