// Browser-storage data layer (old mode). Used when NEXT_PUBLIC_USE_DATABASE is not "true".
// Data lives in each browser's localStorage, plus a server memory copy that resets on restart.
// Centralized database functions and safe storage helper

import {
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
  BookingWaiver,
  Review,
  AuditLog,
  SystemConfig,
  SupportTicket,
  VideoItem,
} from '@/shared/types';
import { CACHE_TTL, withCache, invalidateCache, invalidateCachePrefix } from '@/shared/lib/cache';

// Initial fallback mock data
const defaultAdventures: Adventure[] = [
  {
    id: '1',
    title: 'Mountain Hiking Adventure',
    description: 'Experience the thrill of trekking through mountain ranges with breathtaking views. Suitable for all skill levels with experienced guides.',
    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&h=600&fit=crop',
    category: 'Hiking',
    price: 2500,
    duration: 480,
    maxParticipants: 15,
    difficulty: 'Moderate',
    location: 'Mount Pinatubo, Philippines',
    includes: ['Guide', 'Meals', 'Equipment', 'Transport'],
    requirements: ['Comfortable shoes', 'Water bottle', 'Sunscreen'],
    featured: true,
    active: true,
    coordinatorId: 'user-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Kayapa Quadpeak',
    description: 'Four summits in one traverse through the pine and mossy forests of Kayapa. A long, rewarding climb with wide ridge views of the Cordillera.',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&h=900&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&h=900&fit=crop',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=900&fit=crop',
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&h=900&fit=crop',
    ],
    videoUrl: 'https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4',
    category: 'Hiking',
    price: 3500,
    duration: 1440,
    durationLabel: '2D/1N',
    maxParticipants: 15,
    difficulty: 'Hard',
    location: 'Kayapa, Nueva Vizcaya',
    includes: ['Guide', 'Permits', 'Environmental fees', 'Transport'],
    requirements: ['Trek shoes', '3L water', 'Rain gear', 'Headlamp'],
    featured: true,
    active: true,
    coordinatorId: 'user-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'Cave Exploring Underground',
    description: 'Dive deep into mysterious limestone caves and discover hidden formations underground with certified guides.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&h=600&fit=crop',
    category: 'Caving',
    price: 1800,
    duration: 240,
    maxParticipants: 10,
    difficulty: 'Hard',
    location: 'Rio Tuba, Palawan',
    includes: ['Guide', 'Registration', 'Equipment', 'Park fees'],
    requirements: ['Physical fitness', 'Flashlight'],
    featured: false,
    active: true,
    coordinatorId: 'user-2',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultUsers: User[] = [
  {
    id: 'user-1',
    email: 'admin@bnr.ph',
    name: 'Admin User',
    password: 'admin123',
    role: UserRole.ADMIN,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'user-2',
    email: 'maria@bnr.ph',
    name: 'Maria Santos',
    password: 'maria123',
    role: UserRole.COORDINATOR,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'user-3',
    email: 'john@example.com',
    name: 'John Doe',
    password: 'john123',
    role: UserRole.USER,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultBatches: DepartureBatch[] = [
  {
    id: 'batch-1',
    adventureId: '1',
    adventureTitle: 'Mountain Hiking Adventure',
    departureDate: '2026-11-28',
    returnDate: '2026-11-29',
    coordinatorId: 'user-2',
    coordinatorName: 'Maria Santos',
    maxCapacity: 15,
    bookedSlots: 11,
    price: 2500,
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'batch-2',
    adventureId: '2',
    adventureTitle: 'Kayapa Quadpeak',
    departureDate: '2026-12-05',
    returnDate: '2026-12-05',
    coordinatorId: 'user-1',
    coordinatorName: 'Admin User',
    maxCapacity: 30,
    bookedSlots: 24,
    price: 500,
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'batch-3',
    adventureId: '3',
    adventureTitle: 'Cave Exploring Underground',
    departureDate: '2026-12-12',
    returnDate: '2026-12-13',
    coordinatorId: 'user-2',
    coordinatorName: 'Maria Santos',
    maxCapacity: 10,
    bookedSlots: 10,
    price: 1800,
    status: 'sold_out',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultReceipts: PaymentReceipt[] = [
  {
    id: 'receipt-1',
    bookingId: 'booking-sample-1',
    userId: 'user-3',
    adventureTitle: 'Mountain Hiking Adventure',
    amount: 2500,
    paymentMethod: 'gcash',
    referenceNumber: 'GCASH-98234123',
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&fit=crop',
    notes: 'Paid full amount via GCash Express Send',
    status: 'submitted',
    submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'receipt-2',
    bookingId: 'booking-sample-2',
    userId: 'user-2',
    adventureTitle: 'Kayapa Quadpeak',
    amount: 500,
    paymentMethod: 'maya',
    referenceNumber: 'MAYA-77123910',
    receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&fit=crop',
    notes: 'Downpayment for coastal drive',
    status: 'verified',
    submittedAt: new Date(Date.now() - 86400000).toISOString(),
    verifiedAt: new Date(Date.now() - 43200000).toISOString(),
  },
];

const defaultNotifications: Notification[] = [
  {
    id: 'notif-1',
    userId: 'all',
    title: 'PAGASA Weather Advisory: Clear Skies this Weekend',
    message: 'Good news! Mt. Pinatubo and surrounding trails forecast sunny conditions with cool breezes. Prepare sun protection and 2L water.',
    type: 'advisory',
    read: false,
    linkUrl: '/adventures/1',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: 'notif-2',
    userId: 'user-3',
    title: 'Payment Slip Received for Mt. Pinatubo',
    message: 'We received your GCash deposit slip (Ref: GCASH-98234123). Coordinator Maria is reviewing the bank verification.',
    type: 'payment',
    read: false,
    linkUrl: '/bookings/sample-booking-1',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'notif-3',
    userId: 'user-3',
    title: 'Pre-Climb Assembly Instructions Ready',
    message: 'Your jump-off schedule is set for 02:30 AM at Greenfield District. Review the packing checklist and sign your digital safety waiver.',
    type: 'coordinator',
    read: true,
    linkUrl: '/bookings/sample-booking-1/prep',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const defaultWaivers: BookingWaiver[] = [
  {
    id: 'waiver-1',
    bookingId: 'sample-booking-1',
    userId: 'user-3',
    participantName: 'John Doe',
    emergencyContactName: 'Elena Doe',
    emergencyContactPhone: '0917 555 4321',
    relationship: 'Spouse',
    medicalConditions: 'Mild exercise-induced asthma (brings inhaler)',
    allergies: 'None',
    signedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const defaultReviews: Review[] = [
  {
    id: 'review-1',
    adventureId: '1',
    adventureTitle: 'Mountain Hiking Adventure',
    userId: 'user-3',
    userName: 'John Doe',
    rating: 5,
    comment: 'Incredible sunrise view over the Pinatubo crater! Maria kept a comfortable pace for beginners and the packed trail lunch was great.',
    summitDate: '2026-10-18',
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: 'review-2',
    adventureId: '2',
    adventureTitle: 'Kayapa Quadpeak',
    userId: 'user-3',
    userName: 'John Doe',
    rating: 5,
    comment: 'Tough but worth it. Four summits, great guides, and the mossy forest on the last peak was unreal.',
    summitDate: '2026-09-25',
    createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
  },
];

const defaultAuditLogs: AuditLog[] = [
  {
    id: 'audit-1',
    actorId: 'user-1',
    actorName: 'Admin User',
    actorRole: 'ADMIN',
    action: 'Verified Deposit Receipt',
    category: 'payment',
    targetId: 'receipt-2',
    details: 'Approved Maya payment MAYA-77123910 (₱500) and confirmed booking slot.',
    timestamp: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 'audit-2',
    actorId: 'user-1',
    actorName: 'Admin User',
    actorRole: 'ADMIN',
    action: 'Scheduled Departure Batch',
    category: 'schedule',
    targetId: 'batch-1',
    details: 'Opened Mountain Hiking Adventure batch for Nov 28–29, 2026 (15 pax, Lead: Maria Santos).',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'audit-3',
    actorId: 'user-2',
    actorName: 'Maria Santos',
    actorRole: 'COORDINATOR',
    action: 'Published Trail Advisory',
    category: 'adventure',
    targetId: '1',
    details: 'Posted clear-weather weekend forecast for Mount Pinatubo trail.',
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
];

const defaultSystemConfig: SystemConfig = {
  organizationName: 'Biyahe Ni Ray',
  tagline: 'Philippine Trail Expeditions',
  supportEmail: 'support@biyaheniray.ph',
  emergencyHotline: '+63 917 123 4567',
  gcashName: 'Ray M. (Biyahe Ni Ray)',
  gcashNumber: '0917 849 2831',
  mayaName: 'Biyahe Ni Ray Inc.',
  mayaNumber: '0918 732 9401',
  bdoAccountName: 'Biyahe Ni Ray Travel & Tours',
  bdoAccountNumber: '0049 8102 3847',
  bpiAccountName: 'Biyahe Ni Ray Tours',
  bpiAccountNumber: '2940 1829 34',
  enabledPaymentMethods: ['gcash'],
  depositPercentage: 50,
  cancellationPolicy:
    'Downpayments are 100% refundable or rebookable in the event of PAGASA typhoon signals, DENR trail closures, or natural calamities. Voluntary cancellations within 72 hours of jump-off are transferable to another joiner.',
  updatedAt: new Date().toISOString(),
};

const defaultSupportTickets: SupportTicket[] = [
  {
    id: 'ticket-1',
    userId: 'user-3',
    userName: 'John Doe',
    userEmail: 'john@example.com',
    bookingId: 'booking-sample-1',
    subject: 'Question about trekking pole rental',
    message: 'Hi! Are trekking poles available to borrow at the jump-off point for Mt. Pinatubo?',
    status: 'open',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
  },
];

// Shared in-memory fallback across Next.js route bundles for server-side execution
const globalForDb = globalThis as unknown as {
  __bnrMemoryStore?: Record<string, string>;
};

const memoryStore: Record<string, string> =
  globalForDb.__bnrMemoryStore ?? {
    'bnr-adventures': JSON.stringify(defaultAdventures),
    'bnr-users': JSON.stringify(defaultUsers),
    'bnr-bookings': JSON.stringify([]),
    'bnr-announcements': JSON.stringify([]),
    'bnr-batches': JSON.stringify(defaultBatches),
    'bnr-payments': JSON.stringify(defaultReceipts),
    'bnr-notifications': JSON.stringify(defaultNotifications),
    'bnr-waivers': JSON.stringify(defaultWaivers),
    'bnr-reviews': JSON.stringify(defaultReviews),
    'bnr-audit-logs': JSON.stringify(defaultAuditLogs),
    'bnr-system-config': JSON.stringify(defaultSystemConfig),
    'bnr-support-tickets': JSON.stringify(defaultSupportTickets),
    'bnr-videos': JSON.stringify([]),
  };

if (!globalForDb.__bnrMemoryStore) {
  globalForDb.__bnrMemoryStore = memoryStore;
}

const storage = {
  getItem: (key: string): string | null => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const item = window.localStorage.getItem(key);
        if (item) return item;
      } catch (e) {
        console.warn('localStorage read error:', e);
      }
    }
    return memoryStore[key] || null;
  },
  setItem: (key: string, value: string): void => {
    memoryStore[key] = value;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(key, value);
      } catch (e) {
        console.warn('localStorage write error:', e);
      }
    }
  },
  removeItem: (key: string): void => {
    delete memoryStore[key];
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        console.warn('localStorage remove error:', e);
      }
    }
  },
};

const storageKeys = {
  USERS: 'bnr-users',
  ADVENTURES: 'bnr-adventures',
  BOOKINGS: 'bnr-bookings',
  ANNOUNCEMENTS: 'bnr-announcements',
  BATCHES: 'bnr-batches',
  PAYMENTS: 'bnr-payments',
  NOTIFICATIONS: 'bnr-notifications',
  WAIVERS: 'bnr-waivers',
  REVIEWS: 'bnr-reviews',
  AUDIT_LOGS: 'bnr-audit-logs',
  SYSTEM_CONFIG: 'bnr-system-config',
  SUPPORT_TICKETS: 'bnr-support-tickets',
  VIDEOS: 'bnr-videos',
  SAVED_PREFIX: 'bnr-saved-',
  CURRENT_USER: 'bnr-current-user',
};

// --- Adventure CRUD ---

export async function getAllAdventures(activeOnly: boolean = true): Promise<Adventure[]> {
  return withCache(`adventures:${activeOnly ? 'active' : 'all'}`, CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(storageKeys.ADVENTURES);
    let adventures: Adventure[] = [];
    if (data) {
      try {
        adventures = JSON.parse(data) as Adventure[];
      } catch (e) {
        adventures = defaultAdventures;
      }
    } else {
      adventures = defaultAdventures;
      storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
    }
    // Drop old "(photo demo)" / "(video demo)" labels from saved test data, and save the fix.
    const demoLabel = /\s*\((photo|video) demo\)/i;
    if (adventures.some((a) => demoLabel.test(a.title))) {
      adventures = adventures.map((a) => (demoLabel.test(a.title) ? { ...a, title: a.title.replace(demoLabel, '').trim() } : a));
      storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
    }
    // Earlier seeding could save the same trip twice. Keep the first copy, and save the fix.
    const unique = adventures.filter((a, i) => adventures.findIndex((b) => b.id === a.id) === i);
    if (unique.length !== adventures.length) {
      adventures = unique;
      storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
    }
    return activeOnly ? adventures.filter((a) => a.active) : adventures;
  });
}

export async function getAdventureById(id: string): Promise<Adventure | null> {
  const adventures = await getAllAdventures(false);
  return adventures.find((a) => a.id === id) || null;
}

export async function createAdventure(
  adventure: Omit<Adventure, 'id' | 'createdAt' | 'updatedAt'> | Adventure,
  userId: string
): Promise<Adventure> {
  const adventures = await getAllAdventures(false);
  const newAdventure: Adventure = {
    ...adventure,
    id: (adventure as any).id || Date.now().toString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    coordinatorId: userId,
  };

  adventures.push(newAdventure);
  storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
  invalidateCachePrefix('adventures:');
  return newAdventure;
}

export async function updateAdventure(
  id: string,
  updates: Partial<Adventure>
): Promise<Adventure | null> {
  let adventures = await getAllAdventures(false);
  const index = adventures.findIndex((a) => a.id === id);
  if (index === -1) return null;

  adventures[index] = {
    ...adventures[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
  invalidateCachePrefix('adventures:');
  return adventures[index];
}

export async function deleteAdventure(id: string): Promise<boolean> {
  let adventures = await getAllAdventures(false);
  const index = adventures.findIndex((a) => a.id === id);
  if (index === -1) return false;

  adventures.splice(index, 1);
  storage.setItem(storageKeys.ADVENTURES, JSON.stringify(adventures));
  invalidateCachePrefix('adventures:');
  return true;
}

// --- User Management ---

export async function getAllUsers(): Promise<User[]> {
  return withCache('users:all', CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(storageKeys.USERS);
    let users: User[] = [];
    if (data) {
      try {
        users = JSON.parse(data);
      } catch (e) {
        users = defaultUsers;
      }
    } else {
      users = defaultUsers;
      storage.setItem(storageKeys.USERS, JSON.stringify(users));
    }
    return users;
  });
}

export async function getUserById(userId: string): Promise<User | null> {
  const users = await getAllUsers();
  return users.find((u) => u.id === userId) || null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const users = await getAllUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

export async function createUser(
  name: string,
  email: string,
  password: string,
  phone?: string,
  emergencyContact?: string
): Promise<User> {
  const users = await getAllUsers();

  const newUser: User = {
    id: `user-${Date.now()}`,
    name,
    email,
    password,
    phone,
    emergencyContact,
    role: UserRole.USER,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  users.push(newUser);
  storage.setItem(storageKeys.USERS, JSON.stringify(users));
  invalidateCachePrefix('users:');
  return newUser;
}

export async function updateUser(
  userId: string,
  data: Partial<Omit<User, 'id'>>
): Promise<User | null> {
  const users = await getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return null;

  Object.assign(user, data, { updatedAt: new Date().toISOString() });
  storage.setItem(storageKeys.USERS, JSON.stringify(users));
  invalidateCachePrefix('users:');

  const current = getCurrentUser();
  if (current && current.id === userId) {
    setCurrentUser(user);
  }
  return user;
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<boolean> {
  const users = await getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return false;

  user.role = role;
  user.updatedAt = new Date().toISOString();

  storage.setItem(storageKeys.USERS, JSON.stringify(users));
  invalidateCachePrefix('users:');
  return true;
}

// --- Booking Management ---

export async function createBooking(
  userId: string,
  adventureId: string,
  adventureTitle: string,
  participantNames: string[],
  date: string,
  price?: number
): Promise<Booking> {
  const bookings = await getAllBookings();
  const adventures = await getAllAdventures();
  const adv = adventures.find((a) => a.id === adventureId);
  const calculatedPrice = price && price > 0 
    ? price 
    : ((adv?.price || 2500) * (participantNames.length || 1));

  const newBooking: Booking = {
    id: `booking-${Date.now()}`,
    userId,
    adventureId,
    adventureTitle,
    participantNames,
    participantCount: participantNames.length,
    price: calculatedPrice,
    date,
    // Same as database mode: a new booking waits for payment. It becomes 'confirmed'
    // only when an admin verifies the receipt (updatePaymentReceiptStatus).
    status: 'pending',
    paymentStatus: 'unpaid',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  bookings.push(newBooking);
  storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
  invalidateCachePrefix('bookings:');
  return newBooking;
}

export async function getBookingById(bookingId: string): Promise<Booking | null> {
  const bookings = await getAllBookings();
  return bookings.find((b) => b.id === bookingId) || null;
}

export async function upsertBookingLocal(booking: Booking): Promise<void> {
  const bookings = await getAllBookings();
  const idx = bookings.findIndex((b) => b.id === booking.id);
  if (idx >= 0) {
    bookings[idx] = { ...bookings[idx], ...booking };
  } else {
    bookings.push(booking);
  }
  storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
  invalidateCachePrefix('bookings:');
}

export async function getAllBookings(): Promise<Booking[]> {
  return withCache('bookings:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.BOOKINGS);
    if (!data) return [];
    try {
      return JSON.parse(data) as Booking[];
    } catch (e) {
      return [];
    }
  });
}

export async function getBookingsByUser(userId: string): Promise<Booking[]> {
  const bookings = await getAllBookings();
  return bookings.filter((b) => b.userId === userId);
}

export async function updateBookingStatus(
  bookingId: string,
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled'
): Promise<boolean> {
  const bookings = await getAllBookings();
  const booking = bookings.find((b) => b.id === bookingId);
  if (!booking) return false;

  booking.status = status;
  booking.updatedAt = new Date().toISOString();

  storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
  invalidateCachePrefix('bookings:');
  return true;
}

// --- Announcement Management ---

export async function createAnnouncement(
  title: string,
  content: string,
  targetRole: 'all' | 'users' | 'coordinators' | 'admins',
  priority: 'low' | 'medium' | 'high'
): Promise<Announcement> {
  const announcements = await getAllAnnouncements();

  const newAnnouncement: Announcement = {
    id: `anno-${Date.now()}`,
    title,
    content,
    priority,
    targetRole,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    coordinatorId: 'admin-1',
    createdAt: new Date().toISOString(),
    isRead: false,
  };

  announcements.unshift(newAnnouncement);
  storage.setItem(storageKeys.ANNOUNCEMENTS, JSON.stringify(announcements));
  invalidateCachePrefix('announcements:');
  return newAnnouncement;
}

export async function getAllAnnouncements(): Promise<Announcement[]> {
  return withCache('announcements:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.ANNOUNCEMENTS);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch (e) {
      return [];
    }
  });
}

export async function deleteAnnouncement(announcementId: string): Promise<boolean> {
  const announcements = await getAllAnnouncements();
  const index = announcements.findIndex((a) => a.id === announcementId);
  if (index === -1) return false;
  announcements.splice(index, 1);
  storage.setItem(storageKeys.ANNOUNCEMENTS, JSON.stringify(announcements));
  invalidateCachePrefix('announcements:');
  return true;
}

// --- Current User ---

export function setCurrentUser(user: User | null): void {
  if (user) {
    storage.setItem(storageKeys.CURRENT_USER, JSON.stringify(user));
  } else {
    storage.removeItem(storageKeys.CURRENT_USER);
  }
}

export function getCurrentUser(): User | null {
  const data = storage.getItem(storageKeys.CURRENT_USER);
  if (!data) return null;
  try {
    return JSON.parse(data) as User;
  } catch (e) {
    return null;
  }
}

// --- Stats ---

export async function getUserStats(userId: string) {
  const bookings = await getBookingsByUser(userId);

  return {
    totalBookings: bookings.length,
    completedTrips: bookings.filter((b) => b.status === 'confirmed').length,
  };
}

export async function getCoordinatorStats(coordinatorId: string) {
  const [adventures, bookings] = await Promise.all([
    getAllAdventures(true),
    getAllBookings(),
  ]);

  const userAdventures = adventures.filter((a) => a.coordinatorId === coordinatorId);
  const userBookings = bookings.filter((b) =>
    userAdventures.map((a) => a.id).includes(b.adventureId)
  );

  return {
    totalAdventures: userAdventures.length,
    totalBookings: userBookings.length,
    totalRevenue: userBookings.reduce((sum, b) => sum + (b.price || 0), 0),
    activeBookings: userBookings.filter(
      (b) => userAdventures.map((a) => a.id).includes(b.adventureId) && b.status === 'confirmed'
    ).length,
    completedTrips: userBookings.filter(
      (b) => userAdventures.map((a) => a.id).includes(b.adventureId) && b.status === 'confirmed'
    ).length,
  };
}

// --- Payment Receipt Management ---

export async function getAllPaymentReceipts(): Promise<PaymentReceipt[]> {
  return withCache('payments:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.PAYMENTS);
    if (!data) return defaultReceipts;
    try {
      return JSON.parse(data) as PaymentReceipt[];
    } catch (e) {
      return defaultReceipts;
    }
  });
}

export async function getPaymentReceiptById(id: string): Promise<PaymentReceipt | null> {
  const receipts = await getAllPaymentReceipts();
  return receipts.find((r) => r.id === id) || null;
}

export async function getPaymentReceiptsByBookingId(bookingId: string): Promise<PaymentReceipt[]> {
  const receipts = await getAllPaymentReceipts();
  return receipts.filter((r) => r.bookingId === bookingId);
}

export async function createPaymentReceipt(
  receiptData: Omit<PaymentReceipt, 'id' | 'status' | 'submittedAt'> & { status?: PaymentReceiptStatus }
): Promise<PaymentReceipt> {
  const receipts = await getAllPaymentReceipts();
  const newReceipt: PaymentReceipt = {
    ...receiptData,
    id: `receipt-${Date.now()}`,
    status: receiptData.status || 'submitted',
    submittedAt: new Date().toISOString(),
  };

  receipts.unshift(newReceipt);
  storage.setItem(storageKeys.PAYMENTS, JSON.stringify(receipts));
  invalidateCachePrefix('payments:');

  // Update associated booking paymentStatus
  const bookings = await getAllBookings();
  const booking = bookings.find((b) => b.id === receiptData.bookingId);
  if (booking) {
    booking.paymentStatus = 'payment_submitted';
    booking.updatedAt = new Date().toISOString();
    storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
    invalidateCachePrefix('bookings:');
  }

  return newReceipt;
}

export async function updatePaymentReceiptStatus(
  id: string,
  status: PaymentReceiptStatus,
  rejectionReason?: string
): Promise<PaymentReceipt | null> {
  const receipts = await getAllPaymentReceipts();
  const index = receipts.findIndex((r) => r.id === id);
  if (index === -1) return null;

  receipts[index].status = status;
  if (status === 'verified') {
    receipts[index].verifiedAt = new Date().toISOString();
    delete receipts[index].rejectionReason;
  } else if (status === 'rejected') {
    receipts[index].rejectionReason = rejectionReason || 'Payment details could not be verified.';
  }

  storage.setItem(storageKeys.PAYMENTS, JSON.stringify(receipts));
  invalidateCachePrefix('payments:');

  // Also update corresponding booking status
  const bookingId = receipts[index].bookingId;
  const bookings = await getAllBookings();
  const booking = bookings.find((b) => b.id === bookingId);
  if (booking) {
    if (status === 'verified') {
      booking.status = 'confirmed';
      booking.paymentStatus = 'verified';
    } else if (status === 'rejected') {
      booking.paymentStatus = 'rejected';
    }
    booking.updatedAt = new Date().toISOString();
    storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
    invalidateCachePrefix('bookings:');
  }

  return receipts[index];
}

// --- Departure Batch Management ---

export async function getAllDepartureBatches(): Promise<DepartureBatch[]> {
  return withCache('batches:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.BATCHES);
    if (!data) return defaultBatches;
    try {
      return JSON.parse(data) as DepartureBatch[];
    } catch (e) {
      return defaultBatches;
    }
  });
}

export async function getDepartureBatchById(id: string): Promise<DepartureBatch | null> {
  const batches = await getAllDepartureBatches();
  return batches.find((b) => b.id === id) || null;
}

export async function getDepartureBatchesByAdventure(adventureId: string): Promise<DepartureBatch[]> {
  const batches = await getAllDepartureBatches();
  return batches.filter((b) => b.adventureId === adventureId);
}

export async function createDepartureBatch(
  batchData: Omit<DepartureBatch, 'id' | 'bookedSlots' | 'createdAt' | 'updatedAt'>
): Promise<DepartureBatch> {
  const batches = await getAllDepartureBatches();
  const newBatch: DepartureBatch = {
    ...batchData,
    // Random suffix: several departures can be created in the same millisecond.
    id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    bookedSlots: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  batches.push(newBatch);
  storage.setItem(storageKeys.BATCHES, JSON.stringify(batches));
  invalidateCachePrefix('batches:');
  return newBatch;
}

export async function updateDepartureBatch(
  id: string,
  updates: Partial<DepartureBatch>
): Promise<DepartureBatch | null> {
  const batches = await getAllDepartureBatches();
  const index = batches.findIndex((b) => b.id === id);
  if (index === -1) return null;

  batches[index] = {
    ...batches[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  storage.setItem(storageKeys.BATCHES, JSON.stringify(batches));
  invalidateCachePrefix('batches:');
  return batches[index];
}

export async function deleteDepartureBatch(id: string): Promise<boolean> {
  const batches = await getAllDepartureBatches();
  const index = batches.findIndex((b) => b.id === id);
  if (index === -1) return false;

  batches.splice(index, 1);
  storage.setItem(storageKeys.BATCHES, JSON.stringify(batches));
  invalidateCachePrefix('batches:');
  return true;
}

// --- Notification Management ---

export async function getAllNotifications(userId?: string): Promise<Notification[]> {
  const notifs = await withCache('notifications:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.NOTIFICATIONS);
    if (data) {
      try {
        return JSON.parse(data) as Notification[];
      } catch (e) {
        return defaultNotifications;
      }
    }
    return defaultNotifications;
  });
  if (!userId) return notifs;
  return notifs.filter((n) => n.userId === userId || n.userId === 'all');
}

export async function createNotification(
  notif: Omit<Notification, 'id' | 'read' | 'createdAt'>
): Promise<Notification> {
  const notifs = await getAllNotifications();
  const newNotif: Notification = {
    ...notif,
    id: `notif-${Date.now()}`,
    read: false,
    createdAt: new Date().toISOString(),
  };

  notifs.unshift(newNotif);
  storage.setItem(storageKeys.NOTIFICATIONS, JSON.stringify(notifs));
  invalidateCachePrefix('notifications:');
  return newNotif;
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  const notifs = await getAllNotifications();
  const notif = notifs.find((n) => n.id === id);
  if (!notif) return false;
  notif.read = true;
  storage.setItem(storageKeys.NOTIFICATIONS, JSON.stringify(notifs));
  invalidateCachePrefix('notifications:');
  return true;
}

export async function getUnreadNotificationCount(userId?: string): Promise<number> {
  const uid = userId || getCurrentUser()?.id;
  if (!uid) return 0;
  return (await getAllNotifications(uid)).filter((n) => !n.read).length;
}

export async function updateNotificationPrefs(userId: string, prefs: NotificationPrefs): Promise<User | null> {
  const { emailNotifications, bookingUpdates } = prefs;
  const patch: NotificationPrefs = {};
  if (typeof emailNotifications === 'boolean') patch.emailNotifications = emailNotifications;
  if (typeof bookingUpdates === 'boolean') patch.bookingUpdates = bookingUpdates;
  return updateUser(userId, patch);
}

export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  const notifs = await getAllNotifications();
  notifs.forEach((n) => {
    if (n.userId === userId || n.userId === 'all') {
      n.read = true;
    }
  });
  storage.setItem(storageKeys.NOTIFICATIONS, JSON.stringify(notifs));
  invalidateCachePrefix('notifications:');
  return true;
}

// --- Waiver Management ---

export async function getAllWaivers(): Promise<BookingWaiver[]> {
  return withCache('waivers:all', CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(storageKeys.WAIVERS);
    if (!data) return defaultWaivers;
    try {
      return JSON.parse(data) as BookingWaiver[];
    } catch (e) {
      return defaultWaivers;
    }
  });
}

export async function getWaiverByBookingId(bookingId: string): Promise<BookingWaiver | null> {
  const waivers = await getAllWaivers();
  return waivers.find((w) => w.bookingId === bookingId) || null;
}

export async function submitWaiver(
  waiverData: Omit<BookingWaiver, 'id' | 'signedAt'>
): Promise<BookingWaiver> {
  const waivers = await getAllWaivers();
  const existingIndex = waivers.findIndex((w) => w.bookingId === waiverData.bookingId);

  const newWaiver: BookingWaiver = {
    ...waiverData,
    id: existingIndex !== -1 ? waivers[existingIndex].id : `waiver-${Date.now()}`,
    signedAt: new Date().toISOString(),
  };

  if (existingIndex !== -1) {
    waivers[existingIndex] = newWaiver;
  } else {
    waivers.push(newWaiver);
  }

  storage.setItem(storageKeys.WAIVERS, JSON.stringify(waivers));
  invalidateCachePrefix('waivers:');

  // Update booking waiverSigned flag
  const bookings = await getAllBookings();
  const booking = bookings.find((b) => b.id === waiverData.bookingId);
  if (booking) {
    booking.waiverSigned = true;
    booking.updatedAt = new Date().toISOString();
    storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
    invalidateCachePrefix('bookings:');
  }

  return newWaiver;
}

// --- Check-in Management ---

export async function toggleBookingCheckIn(bookingId: string, checkedIn: boolean): Promise<boolean> {
  const bookings = await getAllBookings();
  const booking = bookings.find((b) => b.id === bookingId);
  if (!booking) return false;

  booking.checkedIn = checkedIn;
  booking.updatedAt = new Date().toISOString();
  storage.setItem(storageKeys.BOOKINGS, JSON.stringify(bookings));
  invalidateCachePrefix('bookings:');
  return true;
}

// --- Saved Wishlist Management ---

export async function getSavedAdventureIds(userId: string): Promise<string[]> {
  return withCache(`saved:${userId}`, CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(`${storageKeys.SAVED_PREFIX}${userId}`);
    if (!data) return ['1']; // Seed one saved trail for immediate discovery
    try {
      return JSON.parse(data) as string[];
    } catch {
      return [];
    }
  });
}

export async function toggleSavedAdventure(userId: string, adventureId: string): Promise<string[]> {
  const current = await getSavedAdventureIds(userId);
  const exists = current.includes(adventureId);
  const updated = exists
    ? current.filter((id) => id !== adventureId)
    : [...current, adventureId];
  storage.setItem(`${storageKeys.SAVED_PREFIX}${userId}`, JSON.stringify(updated));
  invalidateCache(`saved:${userId}`);
  return updated;
}

// --- Reviews & Summit Logbook ---

export async function getAllReviews(adventureId?: string): Promise<Review[]> {
  const reviews = await withCache('reviews:all', CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(storageKeys.REVIEWS);
    if (data) {
      try {
        return JSON.parse(data) as Review[];
      } catch {
        return defaultReviews;
      }
    }
    return defaultReviews;
  });
  return adventureId ? reviews.filter((r) => r.adventureId === adventureId) : reviews;
}

export async function createReview(
  reviewData: Omit<Review, 'id' | 'createdAt'>
): Promise<Review> {
  const reviews = await getAllReviews();
  const newReview: Review = {
    ...reviewData,
    id: `review-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  reviews.unshift(newReview);
  storage.setItem(storageKeys.REVIEWS, JSON.stringify(reviews));
  invalidateCachePrefix('reviews:');
  return newReview;
}

// --- Audit Logs ---

export async function getAllAuditLogs(): Promise<AuditLog[]> {
  return withCache('audit-logs:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.AUDIT_LOGS);
    if (!data) return defaultAuditLogs;
    try {
      return JSON.parse(data) as AuditLog[];
    } catch {
      return defaultAuditLogs;
    }
  });
}

export async function createAuditLog(
  logData: Omit<AuditLog, 'id' | 'timestamp'>
): Promise<AuditLog> {
  const logs = await getAllAuditLogs();
  const newLog: AuditLog = {
    ...logData,
    id: `audit-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  logs.unshift(newLog);
  storage.setItem(storageKeys.AUDIT_LOGS, JSON.stringify(logs));
  invalidateCachePrefix('audit-logs:');
  return newLog;
}

// --- System Configuration ---

export async function getSystemConfig(): Promise<SystemConfig> {
  return withCache('config:system', CACHE_TTL.LONG, async () => {
    const data = storage.getItem(storageKeys.SYSTEM_CONFIG);
    if (!data) return defaultSystemConfig;
    try {
      return JSON.parse(data) as SystemConfig;
    } catch {
      return defaultSystemConfig;
    }
  });
}

export async function updateSystemConfig(
  updates: Partial<SystemConfig>
): Promise<SystemConfig> {
  const current = await getSystemConfig();
  const updated: SystemConfig = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  storage.setItem(storageKeys.SYSTEM_CONFIG, JSON.stringify(updated));
  invalidateCache('config:system');
  return updated;
}

// --- Support Tickets ---

export async function getAllSupportTickets(userId?: string): Promise<SupportTicket[]> {
  const tickets = await withCache('support-tickets:all', CACHE_TTL.SHORT, async () => {
    const data = storage.getItem(storageKeys.SUPPORT_TICKETS);
    if (data) {
      try {
        return JSON.parse(data) as SupportTicket[];
      } catch {
        return defaultSupportTickets;
      }
    }
    return defaultSupportTickets;
  });
  return userId ? tickets.filter((t) => t.userId === userId) : tickets;
}

export async function createSupportTicket(
  ticketData: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
): Promise<SupportTicket> {
  const tickets = await getAllSupportTickets();
  const newTicket: SupportTicket = {
    ...ticketData,
    id: `ticket-${Date.now()}`,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  tickets.unshift(newTicket);
  storage.setItem(storageKeys.SUPPORT_TICKETS, JSON.stringify(tickets));
  invalidateCachePrefix('support-tickets:');
  return newTicket;
}

export async function resolveSupportTicket(id: string): Promise<boolean> {
  const tickets = await getAllSupportTickets();
  const ticket = tickets.find((t) => t.id === id);
  if (!ticket) return false;
  ticket.status = 'resolved';
  storage.setItem(storageKeys.SUPPORT_TICKETS, JSON.stringify(tickets));
  invalidateCachePrefix('support-tickets:');
  return true;
}

// --- Video Management (Landing Page & Adventures) ---

export async function getAllVideos(filters?: {
  placement?: 'landing' | 'adventure';
  adventureId?: string;
  activeOnly?: boolean;
}): Promise<VideoItem[]> {
  const videos = await withCache('videos:all', CACHE_TTL.MEDIUM, async () => {
    const data = storage.getItem(storageKeys.VIDEOS);
    if (data) {
      try {
        return JSON.parse(data) as VideoItem[];
      } catch {
        return [];
      }
    }
    return [];
  });

  return videos.filter((v) => {
    if (filters?.activeOnly && !v.active) return false;
    if (filters?.placement && v.placement !== filters.placement) return false;
    if (filters?.adventureId && v.adventureId !== filters.adventureId) return false;
    return true;
  });
}

export async function createVideo(
  videoData: Omit<VideoItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<VideoItem> {
  const videos = await getAllVideos();
  const newVideo: VideoItem = {
    ...videoData,
    id: `video-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  videos.unshift(newVideo);
  storage.setItem(storageKeys.VIDEOS, JSON.stringify(videos));
  invalidateCachePrefix('videos:');
  return newVideo;
}

export async function updateVideo(
  id: string,
  updates: Partial<VideoItem>
): Promise<VideoItem | null> {
  const videos = await getAllVideos();
  const index = videos.findIndex((v) => v.id === id);
  if (index === -1) return null;

  videos[index] = {
    ...videos[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  storage.setItem(storageKeys.VIDEOS, JSON.stringify(videos));
  invalidateCachePrefix('videos:');
  return videos[index];
}

export async function deleteVideo(id: string): Promise<VideoItem | null> {
  const videos = await getAllVideos();
  const index = videos.findIndex((v) => v.id === id);
  if (index === -1) return null;

  const [removed] = videos.splice(index, 1);
  storage.setItem(storageKeys.VIDEOS, JSON.stringify(videos));
  invalidateCachePrefix('videos:');
  return removed;
}
