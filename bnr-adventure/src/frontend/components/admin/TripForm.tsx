'use client';

import { FormEvent, KeyboardEvent, ReactNode, useState } from 'react';
import { MapPin, Minus, Plus, X, AlertTriangle } from 'lucide-react';
import { User } from '@/shared/types';

import { adventureSchema, withPublishRules } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import { DriverFields, MeetupFields } from './TripLogisticsFields';
import type { JumpOff, PickupPoint, TripDriver } from '@/shared/types';
import FieldError from '@/frontend/components/ui/FieldError';
type Difficulty = 'Easy' | 'Moderate' | 'Hard';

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

const BASE_CATEGORIES = ['Hiking', 'Caving', 'Camping', 'Waterfalls', 'Community'];

const DIFFICULTIES: { value: Difficulty; label: string; hint: string }[] = [
  { value: 'Easy', label: 'Easy', hint: 'First-timers. Short, well-marked trail.' },
  { value: 'Moderate', label: 'Moderate', hint: 'Some hiking experience. Steady climbs.' },
  { value: 'Hard', label: 'Hard', hint: 'Fit, experienced joiners. Long or steep.' },
];

const INCLUDE_SUGGESTIONS = ['Accredited guide', 'DENR permits', 'Environmental fees', 'Transport', 'Meals', 'Tent', 'Insurance', 'Certificate'];
const REQUIREMENT_SUGGESTIONS = ['Trek shoes', '2L water', 'Trail snacks', 'Rain gear', 'Headlamp', 'Valid ID', 'Medical certificate'];

const inputCls =
  'h-11 w-full rounded-xl border border-forest/20 bg-white px-3 text-sm text-forest placeholder:text-muted/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15';

interface Props {
  coordinators: User[];
  /** Locations already used by other trips, offered as suggestions. */
  knownLocations: string[];
  /** Extra categories already in use, merged with the defaults. */
  knownCategories: string[];
  submitting: boolean;
  error: string | null;
  /** Rendered in the "When" section (the departure dates editor). */
  datesSlot: ReactNode;
  /** Rendered in the photos section (upload / link fields). */
  mediaSlot: ReactNode;
  onSubmit: (draft: TripDraft) => void;
  onCancel: () => void;
  initial?: TripDraft;
}

export default function TripForm({ coordinators, knownLocations, knownCategories, submitting, error, datesSlot, mediaSlot, onSubmit, onCancel, initial }: Props) {
  const [d, setD] = useState<TripDraft>(initial ?? emptyTripDraft(coordinators[0]?.id));
  const set = <K extends keyof TripDraft>(key: K, value: TripDraft[K]) => setD((prev) => ({ ...prev, [key]: value }));
  const categories = Array.from(new Set([...BASE_CATEGORIES, ...knownCategories.filter(Boolean)]));
  const duration = tripDuration(d);
  const v = useFormValidation(
    // Publishing needs the Packing & assembly details; a draft (Open for booking off) can skip them.
    withPublishRules(
      adventureSchema.pick({ title: true, description: true, category: true, difficulty: true, price: true, location: true, includes: true, requirements: true, drivers: true, pickupPoints: true, jumpOff: true, coordinatorId: true, active: true })
    ),
    d
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!v.submit()) return;
    onSubmit({ ...d, title: d.title.trim(), location: d.location.trim(), description: d.description.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6 font-manrope">

      {/* ── The trip ── */}
      <Section title="The trip">
        <Field label="Trip name" htmlFor="trip-title" required>
          <input
            id="trip-title"
            type="text"
            required
            maxLength={80}
            autoComplete="off"
            placeholder="Mt. Pulag via Akiki trail"
            value={d.title}
            onChange={(e) => set('title', e.target.value)}
            {...v.field('title')}
            className={inputCls}
          />
          <FieldError {...v.errorProps('title')} />
        </Field>

        <Field label="Category" as="div">
          <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Chip key={c} selected={d.category === c} onClick={() => set('category', c)}>
                {c}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Difficulty" as="div">
          <div role="radiogroup" aria-label="Difficulty" className="grid grid-cols-3 gap-2 phone:grid-cols-1">
            {DIFFICULTIES.map((x) => {
              const on = d.difficulty === x.value;
              return (
                <button
                  key={x.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set('difficulty', x.value)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 ${
                    on ? 'border-forest bg-forest/[0.05]' : 'border-forest/15 bg-white hover:border-forest/35'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-forest">
                    <span className={`grid h-4 w-4 place-items-center rounded-full border ${on ? 'border-forest' : 'border-forest/30'}`}>
                      {on && <span className="h-2 w-2 rounded-full bg-forest" />}
                    </span>
                    {x.label}
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-muted">{x.hint}</span>
                </button>
              );
            })}
          </div>
        </Field>
      </Section>

      {/* ── Price & group ── */}
      <Section title="Price and group size">
        <div className="grid grid-cols-2 gap-4 phone:grid-cols-1">
          <Field label="Price" htmlFor="trip-price" required hint="Per joiner, in pesos">
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-sm text-muted">₱</span>
              <input
                id="trip-price"
                type="number"
                inputMode="numeric"
                required
                min={1}
                step={50}
                placeholder="2,500"
                value={d.price}
                onChange={(e) => set('price', e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                max={1000000}
                {...v.field('price')}
                className={`${inputCls} pl-7 tabular-nums`}
              />
            </div>
            <FieldError {...v.errorProps('price')} />
          </Field>

          <Field label="Seats per departure" as="div" hint="Per date">
            <Stepper value={d.maxParticipants} min={1} max={100} onChange={(n) => set('maxParticipants', n)} label="Seats per departure" unit="seats" />
          </Field>
        </div>
      </Section>

      {/* ── Where & when ── */}
      <Section title="Where and when">
        <Field label="Location" htmlFor="trip-location" required hint="Mountain or spot, then province">
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="trip-location"
              type="text"
              required
              list="trip-location-options"
              autoComplete="off"
              placeholder="Kabayan, Benguet"
              value={d.location}
              onChange={(e) => set('location', e.target.value)}
              maxLength={120}
              {...v.field('location')}
              className={`${inputCls} pl-9`}
            />
            <datalist id="trip-location-options">
              {knownLocations.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </div>
          <FieldError {...v.errorProps('location')} />
        </Field>

        <Field label="Length" as="div" hint={`Shown to joiners as “${duration.label}”`}>
          <div className="space-y-3">
            <div role="radiogroup" aria-label="Trip length" className="inline-flex rounded-xl bg-forest/[0.06] p-1">
              {(['day', 'overnight'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={d.durationKind === k}
                  onClick={() => set('durationKind', k)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                    d.durationKind === k ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-forest'
                  }`}
                >
                  {k === 'day' ? 'Day trip' : 'Overnight'}
                </button>
              ))}
            </div>

            {d.durationKind === 'day' ? (
              <div className="flex flex-wrap items-center gap-2">
                <Stepper
                  value={d.hoursMin}
                  min={1}
                  max={24}
                  label="Shortest, in hours"
                  onChange={(n) => setD((p) => ({ ...p, hoursMin: n, hoursMax: Math.max(n, p.hoursMax) }))}
                />
                <span className="text-sm text-muted">to</span>
                <Stepper
                  value={d.hoursMax}
                  min={1}
                  max={24}
                  label="Longest, in hours"
                  onChange={(n) => setD((p) => ({ ...p, hoursMax: n, hoursMin: Math.min(n, p.hoursMin) }))}
                  unit="hours"
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Stepper value={d.days} min={2} max={14} label="Days" onChange={(n) => set('days', n)} unit="days" />
                <span className="text-sm text-muted tabular-nums">
                  {d.days - 1} {d.days - 1 === 1 ? 'night' : 'nights'}
                </span>
              </div>
            )}
          </div>
        </Field>

        <Field label="Coordinator" htmlFor="trip-coordinator" hint="Leads each departure">
          <select
            id="trip-coordinator"
            value={d.coordinatorId}
            onChange={(e) => set('coordinatorId', e.target.value)}
            {...v.field('coordinatorId')}
            className={inputCls}
          >
            {coordinators.length === 0 && <option value="">No coordinators yet</option>}
            {coordinators.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.role === 'ADMIN' ? ' (admin)' : ''}
              </option>
            ))}
          </select>
          <FieldError {...v.errorProps('coordinatorId')} />
        </Field>

        <Field label="Departure dates" as="div" hint="Optional. You can schedule dates later.">
          {datesSlot}
        </Field>
      </Section>

      {/* ── Story ── */}
      <Section title="Photos and description">
        {mediaSlot}
        <Field label="Description" htmlFor="trip-description" hint="What joiners will see and do. Keep it to a short paragraph or two.">
          <textarea
            id="trip-description"
            rows={4}
            maxLength={1200}
            placeholder="Start before dawn for the sea of clouds at the summit, then descend through mossy forest…"
            value={d.description}
            onChange={(e) => set('description', e.target.value)}
            {...v.field('description')}
            className={`${inputCls} h-auto py-2.5 leading-relaxed`}
          />
          <FieldError {...v.errorProps('description')} />
          <span className="mt-1 block text-right text-2xs text-muted tabular-nums">{d.description.length}/1200</span>
        </Field>
      </Section>

      {/* ── Included ── */}
      <Section title="Inclusions">
        <Field label="Included in the price" as="div">
          <ChipListInput
            label="Inclusion"
            values={d.includes}
            onChange={(list) => set('includes', list)}
            suggestions={INCLUDE_SUGGESTIONS}
            placeholder="Add an inclusion"
          />
          <FieldError {...v.errorProps('includes')} />
        </Field>
      </Section>

      {/* ── What joiners see under "Packing & assembly" in their booking ── */}
      <Section title="Packing & assembly" hint="Joiners see these in their booking. Needed to publish. A draft can leave them empty.">
        <Field label="Packing checklist" as="div" hint="Also shown on the trip page">
          <ChipListInput
            label="Checklist item"
            values={d.requirements}
            onChange={(list) => set('requirements', list)}
            suggestions={REQUIREMENT_SUGGESTIONS}
            placeholder="Add an item, e.g. Headlamp"
          />
          <FieldError {...v.errorProps('requirements')} />
        </Field>
        <MeetupFields
          pickupPoints={d.pickupPoints}
          jumpOff={d.jumpOff}
          onPickups={(rows) => set('pickupPoints', rows)}
          onJumpOff={(j) => set('jumpOff', j)}
          v={v}
        />
      </Section>

      {/* ── Drivers (staff only) ── */}
      <Section title="Drivers">
        <DriverFields drivers={d.drivers} onDrivers={(rows) => set('drivers', rows)} v={v} />
      </Section>

      {/* ── Visibility ── */}
      <Section title="Visibility">
        <div className="divide-y divide-forest/10 rounded-xl border border-forest/15 bg-white">
          <SwitchRow
            label="Open for booking"
            hint="Joiners can see and book this trip. Turn off to save it as a draft."
            checked={d.active}
            onChange={(v) => set('active', v)}
          />
          <SwitchRow
            label="Feature on the home page"
            hint="Shows this trip in the highlighted spot for travelers."
            checked={d.featured}
            onChange={(v) => set('featured', v)}
          />
        </div>
      </Section>

      {/* Next to the buttons, where the eye is after pressing Publish */}
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      <div className="sheet-actions flex justify-end gap-3 border-t border-forest/10 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-xl border border-forest/20 px-4 text-sm font-medium text-forest transition-colors hover:bg-forest/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-xl bg-forest px-5 text-sm font-medium text-white transition-colors hover:bg-forest-light disabled:opacity-50"
        >
          {submitting ? 'Saving…' : d.active ? 'Publish trip' : 'Save as draft'}
        </button>
      </div>
    </form>
  );
}

/* ── Small building blocks ── */

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 font-display text-base font-medium text-forest">
        {title}
        {hint && <span className="mt-0.5 block font-manrope text-xs font-normal text-muted">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  required,
  as = 'label',
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  as?: 'label' | 'div';
  children: ReactNode;
}) {
  const head = (
    <span className="mb-1.5 flex items-baseline justify-between gap-3">
      <span className="text-sm font-medium text-forest">
        {label}
        {required && <span className="text-clay-deep" aria-hidden> *</span>}
      </span>
      {hint && <span className="text-xs text-muted text-right">{hint}</span>}
    </span>
  );
  return as === 'label' ? (
    <div>
      <label htmlFor={htmlFor} className="block">{head}</label>
      {children}
    </div>
  ) : (
    <div>
      {head}
      {children}
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`h-9 rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 ${
        selected ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-white text-forest hover:border-forest/40'
      }`}
    >
      {children}
    </button>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  unit,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  unit?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n) || min));
  const btn =
    'grid h-11 w-11 place-items-center text-forest transition-colors hover:bg-forest/5 disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex h-11 items-center overflow-hidden rounded-xl border border-forest/20 bg-white">
        <button type="button" aria-label={`Decrease: ${label}`} onClick={() => onChange(clamp(value - 1))} disabled={value <= min} className={btn}>
          <Minus className="h-4 w-4" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className="h-full w-12 border-x border-forest/10 bg-transparent text-center text-sm font-medium text-forest tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <button type="button" aria-label={`Increase: ${label}`} onClick={() => onChange(clamp(value + 1))} disabled={value >= max} className={btn}>
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {unit && <span className="text-sm text-muted">{unit}</span>}
    </div>
  );
}

function ChipListInput({
  label,
  values,
  onChange,
  suggestions,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  suggestions: string[];
  placeholder: string;
}) {
  const [text, setText] = useState('');
  const has = (s: string) => values.some((v) => v.toLowerCase() === s.toLowerCase());
  const add = (raw: string) => {
    const items = raw.split(',').map((s) => s.trim()).filter((s) => s && !has(s));
    if (items.length) onChange([...values, ...items]);
    setText('');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(text);
    } else if (e.key === 'Backspace' && !text && values.length) {
      onChange(values.slice(0, -1));
    }
  };
  const unused = suggestions.filter((s) => !has(s));

  return (
    <div className="space-y-2">
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-forest/20 bg-white px-2 py-1.5 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/15">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-moss-light py-1 pl-2.5 pr-1 text-sm text-forest">
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remove ${v}`}
              className="tap grid h-5 w-5 place-items-center rounded-full text-forest/60 hover:bg-forest/10 hover:text-forest"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          aria-label={`Add ${label.toLowerCase()}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => text.trim() && add(text)}
          placeholder={values.length ? '' : placeholder}
          className="h-8 min-w-[8rem] flex-1 bg-transparent px-1 text-sm text-forest placeholder:text-muted/70 focus:outline-none"
        />
      </div>
      {unused.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted">Quick add:</span>
          {unused.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="tap inline-flex items-center gap-1 rounded-full border border-dashed border-forest/25 px-2.5 py-0.5 text-xs text-forest hover:border-forest/50 hover:bg-forest/5"
            >
              <Plus className="h-3 w-3" /> {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SwitchRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-forest">{label}</p>
        <p className="mt-0.5 text-xs text-muted">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`tap relative mt-0.5 h-[22px] w-10 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/30 focus-visible:ring-offset-2 ${
          checked ? 'bg-forest' : 'bg-gray-300'
        }`}
      >
        <span className={`absolute left-0 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}
