// The data side of the trip forms: the draft a form edits, its length, and cleanup before saving.
// Kept apart from TripForm.tsx so a page can save a trip without loading the form's code
// (TripForm loads only when the admin opens "Add adventure").
import type { JumpOff, PickupPoint, TripDriver } from '@/shared/types';

export type Difficulty = 'Easy' | 'Moderate' | 'Hard';

export interface TripDraft {
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  price: number | '';
  durationKind: 'day' | 'overnight';
  hoursMin: number;
  hoursMax: number;
  days: number;
  maxParticipants: number;
  location: string;
  coordinatorId: string;
  includes: string[];
  requirements: string[];
  drivers: TripDriver[];
  pickupPoints: PickupPoint[];
  jumpOff: JumpOff;
  active: boolean;
  featured: boolean;
}

export const emptyTripDraft = (coordinatorId = ''): TripDraft => ({
  title: '',
  description: '',
  category: 'Hiking',
  difficulty: 'Moderate',
  price: '',
  durationKind: 'day',
  hoursMin: 4,
  hoursMax: 6,
  days: 2,
  maxParticipants: 15,
  location: '',
  coordinatorId,
  includes: ['Accredited guide', 'DENR permits', 'Environmental fees'],
  // The admin writes the packing checklist for each trip (quick-add suggestions help).
  requirements: [],
  drivers: [],
  pickupPoints: [],
  jumpOff: {},
  active: true,
  featured: false,
});

/** "4–6 hrs" / "5 hrs" for day trips, "2D/1N" for overnights, plus the length in minutes. */
export function tripDuration(d: Pick<TripDraft, 'durationKind' | 'hoursMin' | 'hoursMax' | 'days'>) {
  if (d.durationKind === 'overnight') {
    return { label: `${d.days}D/${d.days - 1}N`, minutes: d.days * 24 * 60 };
  }
  const label = d.hoursMin === d.hoursMax ? `${d.hoursMax} hrs` : `${d.hoursMin}–${d.hoursMax} hrs`;
  return { label, minutes: d.hoursMax * 60 };
}

/** Drops rows the admin left completely empty, so a stray "Add" click doesn't block saving. */
export const cleanDrivers = (rows: TripDriver[]) =>
  rows.filter((r) => r.name.trim() || r.phone.trim() || r.vehicle?.trim()).map((r) => ({ ...r, name: r.name.trim(), vehicle: r.vehicle?.trim() || undefined }));
export const cleanPickups = (rows: PickupPoint[]) =>
  rows.filter((r) => r.place.trim() || r.time?.trim() || r.notes?.trim()).map((r) => ({ place: r.place.trim(), time: r.time?.trim() || undefined, notes: r.notes?.trim() || undefined }));
/** Empty parts are dropped, so clearing every field saves an empty jump-off ({}). */
export const cleanJumpOff = (j: JumpOff): JumpOff => ({
  place: j.place?.trim() || undefined,
  time: j.time?.trim() || undefined,
  notes: j.notes?.trim() || undefined,
});
