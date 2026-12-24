// One rule set per form / API body. Forms use them for live feedback; API routes and the
// RPC endpoint enforce the same rules. Keys match the request body fields.
import { z } from 'zod';
import {
  text, optionalText, mobile11, personName, joinerName, email, newPassword, existingPassword, phone, phMobile,
  bankAccount, emergencyContact, id, int, isoDate, todayPH, link, imageRef, orEmpty, once,
} from './fields';

// --- Allowed values ---

export const USER_ROLES = ['USER', 'COORDINATOR', 'ADMIN'] as const;
export const BOOKING_STATUSES = ['confirmed', 'pending', 'completed', 'cancelled'] as const;
export const RECEIPT_STATUSES = ['submitted', 'verified', 'rejected'] as const;
export const PAYMENT_METHODS = ['gcash', 'maya', 'bdo', 'bpi', 'bank_transfer'] as const;
export const DIFFICULTIES = ['Easy', 'Moderate', 'Hard'] as const;
export const BATCH_STATUSES = ['open', 'almost_full', 'sold_out', 'completed', 'cancelled'] as const;
export const ANNOUNCEMENT_TARGETS = ['all', 'users', 'coordinators', 'admins'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const VIDEO_PLACEMENTS = ['landing', 'adventure'] as const;
export const AUDIT_CATEGORIES = ['booking', 'payment', 'schedule', 'user', 'adventure', 'settings'] as const;

export const userRole = z.enum(USER_ROLES, { error: 'Choose a valid role.' });
export const bookingStatus = z.enum(BOOKING_STATUSES, { error: 'Choose a valid booking status.' });
export const receiptStatus = z.enum(RECEIPT_STATUSES, { error: 'Choose a valid payment status.' });

const idempotencyKey = z.string().min(8, 'Invalid request id.').max(100, 'Invalid request id.').optional();
/** Adds "the two passwords match" to a form schema, checked once both are filled in validly. */
const withMatchingPasswords = <T extends z.ZodType>(schema: T, a: string, b: string) =>
  schema.refine((o) => (o as Record<string, unknown>)[a] === (o as Record<string, unknown>)[b], {
    message: 'Passwords do not match.',
    path: [b],
    ...once(a, b),
  });

// --- Accounts ---

export const registerSchema = z.object({
  name: personName(),
  email,
  password: newPassword,
  phone: mobile11(),
  emergencyContact,
  // Data Privacy Act consent; the server refuses sign-ups without it.
  acceptPrivacy: z.literal(true, { error: 'Agree to the Terms and Privacy Policy to create an account.' }),
});
/** Sign-up forms ask for the emergency contact's name and number in two inputs. */
const emergencyInputs = {
  emergencyName: personName('the emergency contact’s name'),
  emergencyPhone: mobile11('the emergency contact’s number'),
};
/** Sign-up form fields: the emergency contact is split into name and number. */
export const registerInputSchema = registerSchema.omit({ emergencyContact: true }).extend(emergencyInputs);
/** Stored and sent as one string: "Maria Cruz 0917 123 4567". */
export const joinEmergencyContact = (name: string, number: string) => `${name.trim()} ${number.trim()}`;
/** Sign-up forms that ask for the password twice. */
export const registerFormSchema = withMatchingPasswords(
  registerInputSchema.extend({ confirmPassword: z.string({ error: 'Type your password again.' }).min(1, 'Type your password again.') }),
  'password',
  'confirmPassword'
);

export const loginSchema = z.object({ email, password: existingPassword });
export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string({ error: 'This reset link is not valid.' }).min(10, 'This reset link is not valid.').max(200, 'This reset link is not valid.'),
  newPassword,
});
export const resetPasswordFormSchema = withMatchingPasswords(
  z.object({ password: newPassword, confirm: z.string().min(1, 'Type your new password again.') }),
  'password',
  'confirm'
);

export const changePasswordSchema = z
  .object({ currentPassword: existingPassword, newPassword })
  .refine((o) => o.currentPassword !== o.newPassword, {
    message: 'Choose a new password that is different from the current one.',
    path: ['newPassword'],
    ...once('currentPassword', 'newPassword'),
  });
export const changePasswordFormSchema = withMatchingPasswords(
  z
    .object({ currentPassword: existingPassword, newPassword, confirmPassword: z.string().min(1, 'Type your new password again.') })
    .refine((o) => o.currentPassword !== o.newPassword, {
      message: 'Choose a new password that is different from the current one.',
      path: ['newPassword'],
      ...once('currentPassword', 'newPassword'),
    }),
  'newPassword',
  'confirmPassword'
);

/** What travelers may change on their own profile. */
export const profileSchema = z.object({
  name: personName(),
  phone: orEmpty(phone()),
  emergencyContact: orEmpty(emergencyContact),
  avatar: orEmpty(imageRef('your photo')),
  password: newPassword.optional(),
});

/** Settings > Notifications. Send only the switches that changed. */
export const notificationPrefsSchema = z
  .object({
    emailNotifications: z.boolean({ error: 'Choose on or off.' }).optional(),
    bookingUpdates: z.boolean({ error: 'Choose on or off.' }).optional(),
  })
  .strict();

const base64url = (label: string, min: number, max: number) =>
  z
    .string({ error: `Missing ${label}.` })
    .min(min, `Invalid ${label}.`)
    .max(max, `Invalid ${label}.`)
    .regex(/^[A-Za-z0-9_-]+={0,2}$/, `Invalid ${label}.`);

/** A browser push subscription (Settings > Notifications > push on this device). */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string({ error: 'Missing push endpoint.' })
    .max(1000, 'Invalid push endpoint.')
    .refine((v) => /^https:\/\/[^\s]+$/.test(v), 'Invalid push endpoint.'),
  keys: z.object({ p256dh: base64url('push key', 40, 200), auth: base64url('push secret', 10, 100) }),
});

/** Admin creating a staff or traveler account. */
export const adminCreateUserSchema = z.object({
  name: personName('the name'),
  email,
  password: newPassword,
  role: userRole,
});

// --- Booking flow ---

export const bookingRequestSchema = z
  .object({
    adventureId: id('trip'),
    batchId: id('departure').optional().nullable(),
    date: orEmpty(isoDate('a departure date')),
    participantNames: z.array(joinerName, { error: 'Add at least one joiner.' }).min(1, 'Add at least one joiner.').max(500, 'Too many joiners.'),
    idempotencyKey,
  })
  .refine((o) => !!o.batchId || !!o.date, { message: 'Choose a departure.', path: ['date'] });

/** The booking form: blank joiner names are allowed (they get a placeholder), filled ones are checked. */
export const bookingFormSchema = z.object({
  date: isoDate('a departure').refine((v) => v >= todayPH(), 'Choose a departure from today onward.'),
  participantNames: z.array(z.union([z.literal(''), joinerName])).min(1, 'Add at least one joiner.'),
});

/** Payment reference numbers: digits only. GCash uses 13, Maya 12; banks vary. */
export const REFERENCE_MIN_DIGITS = 6;
export const REFERENCE_MAX_DIGITS = 20;

export const paymentSchema = z.object({
  amount: int('the amount', 1, 1_000_000),
  paymentMethod: z.enum(PAYMENT_METHODS, { error: 'Choose how you paid.' }),
  // Optional: joiners may leave it blank, and the payment page reads it from the receipt when it can.
  referenceNumber: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || new RegExp(`^\\d{${REFERENCE_MIN_DIGITS},${REFERENCE_MAX_DIGITS}}$`).test(v.replace(/\s/g, '')),
      `Use ${REFERENCE_MIN_DIGITS} to ${REFERENCE_MAX_DIGITS} digits for the reference number, or leave it blank.`
    )
    .default(''),
  notes: optionalText('notes', 500),
  idempotencyKey,
});

export const waiverSchema = z.object({
  participantName: personName('the participant’s name'),
  emergencyContactName: personName('the emergency contact’s name'),
  emergencyContactPhone: phone('the emergency contact’s number'),
  relationship: text('the relationship', 2, 40),
  medicalConditions: optionalText('medical conditions', 1000),
  allergies: optionalText('allergies', 1000),
});

export const reviewSchema = z.object({
  adventureId: id('trip'),
  // Required: a review is always for one of the traveler's own bookings.
  bookingId: id('booking'),
  adventureTitle: optionalText('the trip name', 160),
  rating: int('the rating', 1, 5),
  comment: text('your review', 10, 1000),
  summitDate: orEmpty(isoDate('the trip date')),
});
export const reviewFormSchema = reviewSchema.pick({ rating: true, comment: true });

export const supportTicketSchema = z.object({
  subject: text('a subject', 3, 120),
  message: text('your message', 10, 2000),
  bookingId: orEmpty(id('booking')),
});

// --- Admin: trips and departures ---

/** One driver row in the trip form. */
export const driverSchema = z.object({
  name: personName('the driver’s name'),
  phone: mobile11('the driver’s number'),
  vehicle: optionalText('the vehicle', 60),
});
/** One pickup point row in the trip form. */
export const pickupPointSchema = z.object({
  place: text('the pickup place', 2, 120),
  time: optionalText('the pickup time', 20),
  notes: optionalText('the pickup notes', 200),
});

/** The jump-off in the trip form. Every part is optional, but a time or notes need a place. */
export const jumpOffSchema = z
  .object({
    place: optionalText('the jump-off point', 120),
    time: optionalText('the jump-off time', 20),
    notes: optionalText('the jump-off notes', 500),
  })
  .refine((j) => !!j.place || (!j.time && !j.notes), {
    message: 'Enter the jump-off point, or clear the time and notes.',
    path: ['place'],
  });

const adventureFields = {
  title: text('a trip name', 3, 120),
  description: text('a description', 20, 5000),
  imageUrl: orEmpty(imageRef('the cover photo')),
  images: z.array(imageRef('each photo')).max(10, 'Add up to 10 photos.').optional(),
  videoUrl: orEmpty(link('the video link')),
  category: text('a category', 2, 40),
  price: int('the price', 1, 1_000_000),
  duration: int('the duration', 1, 60 * 24 * 60),
  durationLabel: optionalText('the duration label', 40),
  maxParticipants: int('the number of seats', 1, 500),
  difficulty: z.enum(DIFFICULTIES, { error: 'Choose a difficulty.' }),
  location: text('a location', 2, 120),
  includes: z.array(text('each inclusion', 1, 80)).max(30, 'Add up to 30 inclusions.').optional(),
  requirements: z.array(text('each requirement', 1, 80)).max(30, 'Add up to 30 requirements.').optional(),
  drivers: z.array(driverSchema).max(10, 'Add up to 10 drivers.').optional(),
  pickupPoints: z.array(pickupPointSchema).max(15, 'Add up to 15 pickup points.').optional(),
  jumpOff: jumpOffSchema.optional(),
  featured: z.boolean().optional(),
  active: z.boolean().optional(),
  coordinatorId: orEmpty(id('coordinator')),
};
export const adventureSchema = z.object(adventureFields);
export const adventureUpdateSchema = z.object(adventureFields).partial();

type Publishable = { active?: boolean; requirements?: unknown[]; pickupPoints?: unknown[]; jumpOff?: { place?: string } };
/**
 * A trip that is open for booking needs what joiners see under "Packing & assembly" in their booking:
 * a packing checklist item, a pickup point and the jump-off point. A draft (active: false) can leave them out.
 */
export const withPublishRules = <T extends z.ZodType<Publishable>>(schema: T) =>
  schema
    .refine((o) => (o as Publishable).active === false || !!(o as Publishable).requirements?.length, {
      message: 'Add at least one packing checklist item to publish.',
      path: ['requirements'],
      ...once('requirements', 'active'),
    })
    .refine((o) => (o as Publishable).active === false || !!(o as Publishable).pickupPoints?.length, {
      message: 'Add at least one pickup point to publish.',
      path: ['pickupPoints'],
      ...once('pickupPoints', 'active'),
    })
    .refine((o) => (o as Publishable).active === false || !!(o as Publishable).jumpOff?.place, {
      message: 'Enter the jump-off point to publish.',
      path: ['jumpOff', 'place'],
      ...once('jumpOff', 'active'),
    });
/** The publish rules alone, for the server to check a whole trip: a new one, or a stored one with its changes. */
export const publishCheckSchema = withPublishRules(
  z.object({
    active: z.boolean().optional(),
    requirements: z.array(z.unknown()).optional(),
    pickupPoints: z.array(z.unknown()).optional(),
    jumpOff: z.object({ place: z.string().optional() }).optional(),
  })
);

const departureFields = {
  adventureId: id('trip'),
  adventureTitle: optionalText('the trip name', 160),
  departureDate: isoDate('a departure date'),
  returnDate: isoDate('a return date'),
  coordinatorId: id('coordinator'),
  coordinatorName: optionalText('the coordinator name', 80),
  maxCapacity: int('the number of seats', 1, 500),
  price: int('the price', 0, 1_000_000),
  status: z.enum(BATCH_STATUSES, { error: 'Choose a valid departure status.' }).optional(),
};
const returnAfterDeparture = (o: { departureDate?: string; returnDate?: string }) =>
  !o.departureDate || !o.returnDate || o.returnDate >= o.departureDate;
const returnAfterDepartureMsg = () => ({
  message: 'The return date can’t be before the departure date.',
  path: ['returnDate'],
  ...once('departureDate', 'returnDate'),
});
export const departureSchema = z
  .object(departureFields)
  .refine((o) => o.departureDate >= todayPH(), { message: 'Choose a departure date from today onward.', path: ['departureDate'], ...once('departureDate') })
  .refine(returnAfterDeparture, returnAfterDepartureMsg());
export const departureUpdateSchema = z.object(departureFields).partial().refine(returnAfterDeparture, returnAfterDepartureMsg());

/** The admin "schedule departures" form (dates are checked per row with dateRowSchema). */
export const batchFormSchema = z.object({
  adventureId: id('trip'),
  maxCapacity: int('the number of seats', 1, 500),
  price: int('the price', 0, 1_000_000),
});

/** One row of the departure-dates editor in the admin trip forms. */
export const dateRowSchema = z
  .object({ dep: isoDate('a departure date'), ret: isoDate('a return date') })
  .refine((o) => o.dep >= todayPH(), { message: 'Choose a departure date from today onward.', path: ['dep'], ...once('dep') })
  .refine((o) => o.ret >= o.dep, { message: 'The return date can’t be before the departure date.', path: ['ret'], ...once('dep', 'ret') });

// --- Admin: content and settings ---

export const announcementSchema = z.object({
  title: text('a title', 3, 120),
  content: text('the message', 10, 2000),
  targetRole: z.enum(ANNOUNCEMENT_TARGETS, { error: 'Choose who should see this.' }),
  priority: z.enum(PRIORITIES, { error: 'Choose a priority.' }),
});

export const videoSchema = z
  .object({
    title: text('a title', 3, 120),
    videoUrl: link('the video link'),
    r2Key: optionalText('the storage key', 300),
    placement: z.enum(VIDEO_PLACEMENTS, { error: 'Choose where the video appears.' }),
    adventureId: orEmpty(id('trip')).nullable(),
    active: z.boolean().optional(),
  })
  .refine((o) => o.placement !== 'adventure' || !!o.adventureId, { message: 'Choose the trip this video belongs to.', path: ['adventureId'] });
export const videoUpdateSchema = z
  .object({
    title: text('a title', 3, 120),
    videoUrl: link('the video link'),
    r2Key: optionalText('the storage key', 300),
    placement: z.enum(VIDEO_PLACEMENTS, { error: 'Choose where the video appears.' }),
    adventureId: orEmpty(id('trip')).nullable(),
    active: z.boolean(),
  })
  .partial();

/** Organization settings. Payment details may be left empty when that method is not offered. */
export const systemConfigSchema = z
  .object({
    organizationName: text('the organization name', 2, 80),
    tagline: optionalText('the tagline', 160),
    supportEmail: email,
    emergencyHotline: phone('the emergency hotline'),
    gcashName: orEmpty(text('the GCash account name', 2, 80)),
    gcashNumber: orEmpty(phMobile('the GCash number')),
    mayaName: orEmpty(text('the Maya account name', 2, 80)),
    mayaNumber: orEmpty(phMobile('the Maya number')),
    bdoAccountName: orEmpty(text('the BDO account name', 2, 80)),
    bdoAccountNumber: orEmpty(bankAccount('the BDO account number')),
    bpiAccountName: orEmpty(text('the BPI account name', 2, 80)),
    bpiAccountNumber: orEmpty(bankAccount('the BPI account number')),
    gcashQrUrl: orEmpty(imageRef('the GCash QR code')),
    mayaQrUrl: orEmpty(imageRef('the Maya QR code')),
    bdoQrUrl: orEmpty(imageRef('the BDO QR code')),
    bpiQrUrl: orEmpty(imageRef('the BPI QR code')),
    enabledPaymentMethods: z
      .array(z.enum(['gcash', 'maya', 'bdo', 'bpi'], { error: 'Choose a valid payment method.' }))
      .min(1, 'Turn on at least one payment method.'),
    depositPercentage: int('the deposit percentage', 1, 100),
    cancellationPolicy: text('the cancellation policy', 20, 3000),
  })
  .partial();

export const rejectionReason = optionalText('the reason', 300);

export const auditLogSchema = z.object({
  action: text('the action', 2, 120),
  category: z.enum(AUDIT_CATEGORIES, { error: 'Choose a valid category.' }),
  targetId: text('the target', 1, 100),
  details: z.string().trim().max(1000, 'Use 1000 characters or fewer for details.').default(''),
});
