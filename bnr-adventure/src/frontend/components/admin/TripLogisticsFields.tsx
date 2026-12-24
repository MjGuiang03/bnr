'use client';

import { Plus, Trash2, Truck, MapPin, Footprints } from 'lucide-react';
import type { JumpOff, PickupPoint, TripDriver } from '@/shared/types';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars, digits11 } from '@/frontend/lib/inputFilters';

const inputCls =
  'h-11 w-full rounded-xl border border-forest/20 bg-white px-3 text-sm text-forest placeholder:text-muted/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15';
const removeBtn = 'grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-rose-50 hover:text-rose-700';
const addBtn = 'inline-flex items-center gap-1.5 rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-forest transition-colors hover:bg-forest/5';

/** The parts of useFormValidation these fields use. Errors are keyed like "drivers.0.phone". */
interface Validation {
  field: (name: string) => Record<string, unknown>;
  errorProps: (name: string) => { id: string; message?: string };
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

/** Drivers for one trip. Staff only: joiners never see them. */
export function DriverFields({ drivers, onDrivers, v }: { drivers: TripDriver[]; onDrivers: (rows: TripDriver[]) => void; v: Validation }) {
  const setDriver = (i: number, patch: Partial<TripDriver>) => onDrivers(drivers.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium text-forest"><Truck className="h-4 w-4" /> Drivers</p>
        <p className="text-xs text-muted">Only admins and coordinators see drivers. Joiners don’t.</p>
      </div>
      {drivers.map((r, i) => (
        <div key={i} className="rounded-xl border border-forest/10 bg-sand/40 p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_10rem_1fr_auto]">
            <div>
              <input aria-label={`Driver ${i + 1} name`} placeholder="Driver’s name" maxLength={80} value={r.name}
                onChange={(e) => setDriver(i, { name: nameChars(e.target.value) })} {...v.field(`drivers.${i}.name`)} className={inputCls} />
              <FieldError {...v.errorProps(`drivers.${i}.name`)} />
            </div>
            <div>
              <input aria-label={`Driver ${i + 1} mobile number`} placeholder="09171234567" inputMode="tel" maxLength={11} value={r.phone}
                onChange={(e) => setDriver(i, { phone: digits11(e.target.value) })} {...v.field(`drivers.${i}.phone`)} className={inputCls} />
              <FieldError {...v.errorProps(`drivers.${i}.phone`)} />
            </div>
            <div>
              <input aria-label={`Driver ${i + 1} vehicle`} placeholder="Vehicle and plate (optional)" maxLength={60} value={r.vehicle ?? ''}
                onChange={(e) => setDriver(i, { vehicle: e.target.value })} {...v.field(`drivers.${i}.vehicle`)} className={inputCls} />
              <FieldError {...v.errorProps(`drivers.${i}.vehicle`)} />
            </div>
            <button type="button" aria-label={`Remove driver ${i + 1}`} onClick={() => onDrivers(drivers.filter((_, j) => j !== i))} className={removeBtn}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      {drivers.length < 10 && (
        <button type="button" onClick={() => onDrivers([...drivers, { name: '', phone: '', vehicle: '' }])} className={addBtn}>
          <Plus className="h-3.5 w-3.5" /> Add driver
        </button>
      )}
    </div>
  );
}

/** Pickup points and the jump-off for one trip. Joiners see both in their booking, under Packing & assembly. */
export function MeetupFields({
  pickupPoints,
  jumpOff,
  onPickups,
  onJumpOff,
  v,
}: {
  pickupPoints: PickupPoint[];
  jumpOff: JumpOff;
  onPickups: (rows: PickupPoint[]) => void;
  onJumpOff: (jumpOff: JumpOff) => void;
  v: Validation;
}) {
  const setPickup = (i: number, patch: Partial<PickupPoint>) => onPickups(pickupPoints.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium text-forest"><MapPin className="h-4 w-4" /> Pickup points</p>
          <p className="text-xs text-muted">Joiners see these on the trip page and in their booking.</p>
        </div>
        {pickupPoints.map((r, i) => (
          <div key={i} className="rounded-xl border border-forest/10 bg-sand/40 p-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
              <div>
                <input aria-label={`Pickup ${i + 1} place`} placeholder="e.g. Jollibee EDSA Cubao, near the MRT exit" maxLength={120} value={r.place}
                  onChange={(e) => setPickup(i, { place: e.target.value })} {...v.field(`pickupPoints.${i}.place`)} className={inputCls} />
                <FieldError {...v.errorProps(`pickupPoints.${i}.place`)} />
              </div>
              <div>
                <input aria-label={`Pickup ${i + 1} time`} placeholder="4:00 AM" maxLength={20} value={r.time ?? ''}
                  onChange={(e) => setPickup(i, { time: e.target.value })} {...v.field(`pickupPoints.${i}.time`)} className={inputCls} />
                <FieldError {...v.errorProps(`pickupPoints.${i}.time`)} />
              </div>
              <button type="button" aria-label={`Remove pickup ${i + 1}`} onClick={() => onPickups(pickupPoints.filter((_, j) => j !== i))} className={`${removeBtn} sm:row-span-2`}>
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="sm:col-span-2">
                <input aria-label={`Pickup ${i + 1} notes`} placeholder="Notes (optional), e.g. look for the white van with the BNR sign" maxLength={200} value={r.notes ?? ''}
                  onChange={(e) => setPickup(i, { notes: e.target.value })} {...v.field(`pickupPoints.${i}.notes`)} className={inputCls} />
                <FieldError {...v.errorProps(`pickupPoints.${i}.notes`)} />
              </div>
            </div>
          </div>
        ))}
        {pickupPoints.length < 15 && (
          <button type="button" onClick={() => onPickups([...pickupPoints, { place: '', time: '', notes: '' }])} className={addBtn}>
            <Plus className="h-3.5 w-3.5" /> Add pickup point
          </button>
        )}
        {/* The list's own rule ("add at least one"). Row errors also file under "pickupPoints", so only show it for an empty list. */}
        {pickupPoints.length === 0 && <FieldError {...v.errorProps('pickupPoints')} />}
      </div>

      <div className="space-y-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium text-forest"><Footprints className="h-4 w-4" /> Jump-off</p>
          <p className="text-xs text-muted">Where the hike starts. Joiners see this in their booking, with the pickup points.</p>
        </div>
        <div className="rounded-xl border border-forest/10 bg-sand/40 p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
            <div>
              <input aria-label="Jump-off point" placeholder="e.g. DENR Ranger Station, Brgy. Bashoy, Kabayan" maxLength={120} value={jumpOff.place ?? ''}
                onChange={(e) => onJumpOff({ ...jumpOff, place: e.target.value })} {...v.field('jumpOff.place')} className={inputCls} />
              <FieldError {...v.errorProps('jumpOff.place')} />
            </div>
            <div>
              <input aria-label="Jump-off time" placeholder="6:00 AM" maxLength={20} value={jumpOff.time ?? ''}
                onChange={(e) => onJumpOff({ ...jumpOff, time: e.target.value })} {...v.field('jumpOff.time')} className={inputCls} />
              <FieldError {...v.errorProps('jumpOff.time')} />
            </div>
            <div className="sm:col-span-2">
              <textarea aria-label="Jump-off notes" rows={3} placeholder="Notes (optional), e.g. registration and orientation at the ranger station, last toilet stop" maxLength={500} value={jumpOff.notes ?? ''}
                onChange={(e) => onJumpOff({ ...jumpOff, notes: e.target.value })} {...v.field('jumpOff.notes')} className={`${inputCls} h-auto py-2.5 leading-relaxed`} />
              <FieldError {...v.errorProps('jumpOff.notes')} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
