// Field rules shared by the forms (live feedback) and the API (enforced).
// Every message is written for the person filling in the form.
import { z } from 'zod';

/** Required text: trimmed, between min and max characters. */
export const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(1, `Enter ${label}.`)
    .min(min, `Use at least ${min} characters for ${label}.`)
    .max(max, `Use ${max} characters or fewer for ${label}.`);

/** Optional text: empty or missing is fine, otherwise at most max characters. */
export const optionalText = (label: string, max: number) =>
  z
    .string({ error: `Enter ${label} as text.` })
    .trim()
    .max(max, `Use ${max} characters or fewer for ${label}.`)
    .optional();

// Letters (any language), marks, spaces, apostrophes, periods and hyphens: "Ma. Teresa O'Neil-Cruz".
const NAME_RE = /^[\p{L}][\p{L}\p{M} .'’-]*$/u;

/** A person's name. */
export const personName = (label = 'your name') =>
  text(label, 2, 80).regex(NAME_RE, `Use letters only for ${label} (spaces, ' . - are fine).`);

/** A joiner name on a booking. Digits are allowed for placeholders like "Joiner 2". */
export const joinerName = text('the joiner’s name', 2, 80).regex(
  /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'’-]*$/u,
  'Use letters for joiner names (spaces, \' . - are fine).'
);

export const email = z
  .string({ error: 'Enter an email address.' })
  .trim()
  .toLowerCase()
  .min(1, 'Enter an email address.')
  .max(254, 'That email address is too long.')
  .pipe(z.email('Enter a valid email address, like juan@example.com.'));

/** A new password. bcrypt ignores bytes past 72, so longer passwords are refused. */
export const newPassword = z
  .string({ error: 'Enter a password.' })
  .min(1, 'Enter a password.')
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use 72 characters or fewer.')
  .regex(/[a-z]/, 'Add a lowercase letter.')
  .regex(/[A-Z]/, 'Add a capital letter.')
  .regex(/[0-9]/, 'Add a number.')
  .regex(/[^A-Za-z0-9]/, 'Add a special character, like ! or @.');

/** The same rules as newPassword, as a list for live feedback while typing. */
export const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { label: 'A capital letter (A–Z)', test: (v) => /[A-Z]/.test(v) },
  { label: 'A lowercase letter (a–z)', test: (v) => /[a-z]/.test(v) },
  { label: 'A number (0–9)', test: (v) => /[0-9]/.test(v) },
  { label: 'A special character (! @ # …)', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

/** An existing password (login, confirm current). No strength rules: it was set earlier. */
export const existingPassword = z
  .string({ error: 'Enter your password.' })
  .min(1, 'Enter your password.')
  .max(200, 'That password is too long.');

const stripPhone = (v: string) => v.replace(/[\s().-]/g, '');

/** Philippine mobile (0917 123 4567, +63 917 123 4567) or another country's number with +. */
export const phone = (label = 'a mobile number') =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(1, `Enter ${label}.`)
    .refine(
      (v) => /^(09\d{9}|\+639\d{9}|\+(?!63)\d{7,14})$/.test(stripPhone(v)),
      'Enter a valid mobile number, like 0917 123 4567 or +63 917 123 4567.'
    );

/** Sign-up mobile number: exactly 11 digits, 09XX XXX XXXX. Spaces and dashes are ignored. */
export const mobile11 = (label = 'a mobile number') =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(1, `Enter ${label}.`)
    .refine((v) => /^09\d{9}$/.test(v.replace(/[\s-]/g, '')), `Enter ${label} as 11 digits starting with 09, like 0917 123 4567.`);

/** A Philippine mobile number only (GCash and Maya accounts). */
export const phMobile = (label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .refine((v) => /^(09\d{9}|\+639\d{9})$/.test(stripPhone(v)), `Enter ${label} as a PH mobile number, like 0917 123 4567.`);

/** A bank account number: 8 to 16 digits, spaces and dashes allowed. */
export const bankAccount = (label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .refine((v) => /^\d{8,16}$/.test(v.replace(/[\s-]/g, '')), `Enter ${label} as 8 to 16 digits.`);

/** "Name & number" in one field: needs a name and at least 7 digits. */
export const emergencyContact = text('an emergency contact', 5, 120).refine(
  (v) => /\p{L}{2,}/u.test(v) && (v.match(/\d/g) || []).length >= 7,
  'Add the contact’s name and phone number, like "Maria Cruz 0917 123 4567".'
);

/** Database ids: cuid in database mode, short ids in browser-storage mode. */
export const id = (label = 'item') =>
  z
    .string({ error: `Missing ${label}.` })
    .trim()
    .min(1, `Missing ${label}.`)
    .max(100, `Invalid ${label}.`)
    .regex(/^[A-Za-z0-9_-]+$/, `Invalid ${label}.`);

/** A whole number in a range. Accepts numbers and numeric strings from inputs ("2,500"). */
export const int = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : typeof v === 'string' ? Number(v.replace(/,/g, '')) : v),
    z
      .number({ error: `Enter ${label}.` })
      .refine(Number.isFinite, `Enter ${label} as a number.`)
      .refine(Number.isInteger, `Enter ${label} as a whole number.`)
      .refine((n) => n >= min && n <= max, `${label[0].toUpperCase()}${label.slice(1)} must be between ${min.toLocaleString()} and ${max.toLocaleString()}.`)
  );

/** A calendar date as YYYY-MM-DD that exists (no Feb 30). */
export const isoDate = (label = 'a date') =>
  z
    .string({ error: `Choose ${label}.` })
    .trim()
    .min(1, `Choose ${label}.`)
    .refine((v) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
      const d = new Date(`${v}T00:00:00Z`);
      return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
    }, `Choose ${label} that exists on the calendar.`);

/** Today in the Philippines, as YYYY-MM-DD. */
export const todayPH = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

/** A web link (https:// or http://) or a path on this site ("/media/x.jpg"). */
export const link = (label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .max(2000, `${label[0].toUpperCase()}${label.slice(1)} is too long.`)
    .refine((v) => /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(v) || /^\/(?!\/)[^\s]*$/.test(v), `Enter ${label} as a full link starting with https://.`);

// An inline image (data URL), used when R2 is not set up. Vercel caps a body at 4.5 MB.
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
export const MAX_DATA_IMAGE_CHARS = 3_000_000;

/** A link, or an inline image when uploads are stored without R2. */
export const imageRef = (label: string) =>
  z
    .string({ error: `Add ${label}.` })
    .trim()
    .refine(
      (v) =>
        (v.length <= 2000 && (/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(v) || /^\/(?!\/)[^\s]*$/.test(v))) ||
        (v.length <= MAX_DATA_IMAGE_CHARS && DATA_IMAGE_RE.test(v)),
      `Use an uploaded image or a full link starting with https:// for ${label}.`
    );

/** Makes a rule accept an empty string (an unfilled optional field). */
export const orEmpty = <T extends z.ZodType>(schema: T) => z.union([z.literal(''), schema]).optional();

/** Runs a cross-field check only once the fields it compares are valid on their own. */
export const once = (...keys: string[]) => ({
  when: (payload: { issues: { path?: PropertyKey[] }[] }) => !payload.issues.some((i) => keys.includes(String(i.path?.[0]))),
});
