// Helpers shared by the data modules in this folder.
import type {
  Adventure,
  User,
  DepartureBatch,
  SystemConfig,
  VideoItem,
} from '@/shared/types';

// Dates -> ISO strings, null -> undefined, so rows match the app's types.
export function out<T>(row: any): T {
  if (row === null || row === undefined) return row;
  const o: any = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === null) continue;
    o[k] = v instanceof Date ? v.toISOString() : v;
  }
  return o as T;
}
export const outAll = <T>(rows: any[]): T[] => rows.map((r) => out<T>(r));

export const publicUser = (u: any): User | null => {
  if (!u) return null;
  const { password, ...rest } = u;
  return out<User>(rest);
};

/** A quoted CSV text field. A leading = + - @ gets a ' so spreadsheet apps do not run it as a formula. */
export const csvField = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

// Strip fields that callers must never set directly.
export function pick<T extends object>(obj: any, keys: (keyof T)[]): Partial<T> {
  const o: any = {};
  for (const k of keys) if (obj && obj[k] !== undefined) o[k] = obj[k];
  return o;
}

export const ADVENTURE_FIELDS: (keyof Adventure)[] = [
  'title', 'description', 'imageUrl', 'images', 'videoUrl', 'category', 'price', 'duration', 'durationLabel',
  'maxParticipants', 'difficulty', 'location', 'includes', 'requirements', 'drivers', 'pickupPoints', 'jumpOff', 'featured', 'active', 'coordinatorId',
];
export const BATCH_FIELDS: (keyof DepartureBatch)[] = [
  'adventureId', 'adventureTitle', 'departureDate', 'returnDate', 'coordinatorId', 'coordinatorName',
  'maxCapacity', 'bookedSlots', 'price', 'status',
];
export const CONFIG_FIELDS: (keyof SystemConfig)[] = [
  'organizationName', 'tagline', 'supportEmail', 'emergencyHotline', 'gcashName', 'gcashNumber',
  'mayaName', 'mayaNumber', 'bdoAccountName', 'bdoAccountNumber', 'bpiAccountName', 'bpiAccountNumber',
  'gcashQrUrl', 'mayaQrUrl', 'bdoQrUrl', 'bpiQrUrl', 'enabledPaymentMethods', 'depositPercentage', 'cancellationPolicy',
];
export const VIDEO_FIELDS: (keyof VideoItem)[] = ['title', 'videoUrl', 'r2Key', 'placement', 'adventureId', 'active'];

export const batchStatus = (booked: number, max: number, current?: string) => {
  if (current === 'completed' || current === 'cancelled') return current;
  if (booked >= max) return 'sold_out';
  if (booked >= max * 0.8) return 'almost_full';
  return 'open';
};
