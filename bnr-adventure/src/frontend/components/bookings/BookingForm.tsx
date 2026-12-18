'use client';

import { useState, useEffect, useRef } from 'react';
import { newIdempotencyKey } from '@/frontend/lib/idempotencyKey';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Calendar, AlertCircle, Minus, Plus } from 'lucide-react';
import { getDepartureBatchesByAdventure, upsertBookingLocal, updateDepartureBatch, USE_DATABASE } from '@/frontend/data/client';
import { Adventure, DepartureBatch } from '@/shared/types';
import DragScroll from '@/frontend/components/ui/DragScroll';

import { bookingFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars } from '@/frontend/lib/inputFilters';
const STEPS = ['Trip details', 'Payment', 'Verification'];

/** Step 1 of booking (trip details). Used inside the booking modal on the adventure page. */
export default function BookingForm({ adventure }: { adventure: Adventure }) {
  const router = useRouter();
  const adventureId = adventure.id;
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [date, setDate] = useState('');
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [participantCount, setParticipantCount] = useState(1);
  const [participantNames, setParticipantNames] = useState<string[]>(['']);
  const v = useFormValidation(bookingFormSchema, { date, participantNames });
  const [submitting, setSubmitting] = useState(false);
  // One key per visit to this form; kept across retries after an error.
  const idempotencyKey = useRef('');
  if (!idempotencyKey.current) idempotencyKey.current = newIdempotencyKey();
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {}
    }
    const today = new Date().toISOString().split('T')[0];
    getDepartureBatchesByAdventure(adventureId)
      .then((list) =>
        setBatches(
          list
            .filter((b) => b.departureDate >= today && b.status !== 'cancelled' && b.status !== 'completed')
            .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
        )
      )
      .catch(() => setBatches([]));
  }, [adventureId]);

  const selectedBatch = batches.find((b) => b.id === batchId) || null;
  const slotsLeft = (b: DepartureBatch) => Math.max(0, b.maxCapacity - (b.bookedSlots || 0));
  // Joiner limit = the seats the admin set on the trip, or the seats left on the chosen departure (ADR-028).
  const tripSeats = adventure?.maxParticipants || 15;
  const maxJoiners = selectedBatch ? Math.min(tripSeats, slotsLeft(selectedBatch)) : tripSeats;
  const pricePerPax = selectedBatch?.price || adventure?.price || 0;
  const totalPrice = pricePerPax * participantCount;

  const handleParticipantChange = (count: number) => {
    const validCount = Math.max(1, Math.min(count, maxJoiners));
    setParticipantCount(validCount);
    const newNames = [...participantNames];
    if (validCount > newNames.length) {
      for (let i = newNames.length; i < validCount; i++) newNames.push('');
    } else {
      newNames.splice(validCount);
    }
    setParticipantNames(newNames);
  };

  const handleNameChange = (index: number, val: string) => {
    const updated = [...participantNames];
    updated[index] = val;
    setParticipantNames(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!currentUser) {
      setFormError('Log in first so we can save this booking to your account.');
      return;
    }
    if (!v.submit()) return;

    setSubmitting(true);
    const mainName = currentUser.name || 'Lead joiner';
    const cleanedNames = participantNames.map((name, i) =>
      name.trim() !== '' ? name.trim() : i === 0 ? mainName : `Joiner ${i + 1}`
    );

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          adventureId,
          adventureTitle: adventure?.title || 'Adventure',
          participantNames: cleanedNames,
          participantCount,
          date,
          batchId: batchId || undefined,
          price: totalPrice,
          // Same key on every retry of this form, so a double click or retry cannot book twice.
          idempotencyKey: idempotencyKey.current,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'We couldn’t create your booking.');

      if (!USE_DATABASE) {
        // Browser-storage mode: keep a local copy and update the seat count here.
        await upsertBookingLocal(batchId ? { ...data, batchId } : data);
        if (selectedBatch) {
          const booked = (selectedBatch.bookedSlots || 0) + participantCount;
          await updateDepartureBatch(selectedBatch.id, {
            bookedSlots: booked,
            status: booked >= selectedBatch.maxCapacity ? 'sold_out' : booked >= selectedBatch.maxCapacity * 0.8 ? 'almost_full' : 'open',
          }).catch(() => {});
        }
      }
      router.push(`/bookings/${data.id}/payment`);
    } catch (err: any) {
      setFormError(err?.message || 'We couldn’t create your booking. Check your connection and try again.');
      setSubmitting(false);
    }
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  const inputClass =
    'w-full py-2.5 rounded-xl bg-white border border-forest/20 text-base text-forest outline-none focus:border-forest';

  return (
    <div className="font-manrope text-ink">
      {/* Stepper: this form is step 1; payment and verification follow on /bookings/[id]/payment */}
      <ol className="mb-6 flex items-center">
        {STEPS.map((label, idx) => (
          <li key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold tabular-nums ${
                  idx === 0 ? 'bg-forest text-white' : 'bg-forest/10 text-muted'
                }`}
                aria-current={idx === 0 ? 'step' : undefined}
              >
                {idx + 1}
              </span>
              <span className={`text-sm font-semibold ${idx === 0 ? 'text-forest' : 'text-muted hidden sm:inline'}`}>
                {label}
              </span>
            </div>
            {idx < STEPS.length - 1 && <div className="flex-1 h-0.5 mx-3 rounded-full bg-forest/10" />}
          </li>
        ))}
      </ol>
    {!currentUser && (
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Log in to book this trip.</span>
        </div>
        <Link href={`/login?next=${encodeURIComponent(`/adventures/${adventureId}?book=1`)}`} className="font-semibold underline text-forest shrink-0">
          Log in
        </Link>
      </div>
    )}

    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-4">
        {batches.length > 0 ? (
          <fieldset>
            <legend className="block text-sm font-semibold text-forest mb-1.5">Departure</legend>
            {/* Full-width strip of date tiles; drag, wheel or swipe to see more */}
            <DragScroll className="gap-2 p-1 -m-1">
              {batches.map((b) => {
                const left = slotsLeft(b);
                const full = left === 0 || b.status === 'sold_out';
                const fmt = (d: string) => new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
                const selected = batchId === b.id;
                return (
                  <label
                    key={b.id}
                    className={`relative shrink-0 w-[150px] rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest/40 ${
                      full
                        ? 'opacity-50 cursor-not-allowed border-forest/10'
                        : selected
                        ? 'border-forest bg-forest/5 ring-1 ring-forest cursor-pointer'
                        : 'border-forest/20 cursor-pointer hover:border-forest/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="departure"
                      disabled={full}
                      checked={selected}
                      onChange={() => {
                        setBatchId(b.id);
                        setDate(b.departureDate);
                        if (participantCount > left) handleParticipantChange(left);
                      }}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold text-forest">
                      {fmt(b.departureDate)}
                      {b.returnDate && b.returnDate !== b.departureDate ? ` – ${fmt(b.returnDate)}` : ''}
                    </span>
                    <span className={`block text-xs mt-0.5 ${full ? 'text-rose-700' : left <= 3 ? 'text-clay' : 'text-muted'}`}>
                      {full ? 'Full' : `${left} ${left === 1 ? 'slot' : 'slots'} left`}
                    </span>
                    <span className="block mt-2 text-sm font-semibold text-forest tabular-nums">₱{b.price.toLocaleString()}</span>
                  </label>
                );
              })}
            </DragScroll>
            <FieldError {...v.errorProps('date')} />
          </fieldset>
        ) : (                <div>
          <label htmlFor="departure" className="block text-sm font-semibold text-forest mb-1.5">
            Departure date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="departure"
              type="date"
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              {...v.field('date')}
              required
              className={`${inputClass} pl-10 pr-4`}
            />
          </div>
          <FieldError {...v.errorProps('date')} />
        </div>
        )}

        <div>
          <p id="joiners-label" className="block text-sm font-semibold text-forest mb-1.5">
            Joiners
          </p>
          <div
            role="group"
            aria-labelledby="joiners-label"
            className="inline-flex items-center gap-3"
          >
            <button
              type="button"
              onClick={() => handleParticipantChange(participantCount - 1)}
              disabled={participantCount <= 1}
              aria-label="Remove a joiner"
              className="grid h-10 w-10 place-items-center rounded-full border border-forest/30 bg-white text-forest hover:border-forest hover:bg-forest/5 active:scale-95 disabled:opacity-30 disabled:hover:border-forest/30 disabled:hover:bg-white disabled:cursor-not-allowed transition"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-[40px] text-center font-display text-2xl font-semibold text-forest tabular-nums" aria-live="polite">
              {participantCount}
            </span>
            <button
              type="button"
              onClick={() => handleParticipantChange(participantCount + 1)}
              disabled={participantCount >= maxJoiners}
              aria-label="Add a joiner"
              className="grid h-10 w-10 place-items-center rounded-full border border-forest/30 bg-white text-forest hover:border-forest hover:bg-forest/5 active:scale-95 disabled:opacity-30 disabled:hover:border-forest/30 disabled:hover:bg-white disabled:cursor-not-allowed transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {participantCount >= maxJoiners && maxJoiners > 1 && (
            <p className="mt-1.5 text-xs text-muted">Max {maxJoiners} joiners for this booking.</p>
          )}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-forest">Joiner names</legend>
        <p className="text-sm text-muted">Leave blank if you don’t know yet. You can update names later.</p>
        <div className="grid grid-cols-1 gap-3 pt-1">
          {participantNames.map((pName, idx) => (
            <div key={idx}>
              <label htmlFor={`joiner-${idx}`} className="block text-xs font-semibold text-muted mb-1">
                {idx === 0 ? 'Joiner 1 (you)' : `Joiner ${idx + 1}`}
              </label>
              <input
                id={`joiner-${idx}`}
                type="text"
                autoComplete={idx === 0 ? 'name' : 'off'}
                autoCapitalize="words"
                value={pName}
                placeholder={idx === 0 && currentUser?.name ? currentUser.name : 'Full name'}
                onChange={(e) => handleNameChange(idx, nameChars(e.target.value))}
                maxLength={80}
                {...v.field(`participantNames.${idx}`)}
                className={`${inputClass} px-4`}
              />
              <FieldError {...v.errorProps(`participantNames.${idx}`)} />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="p-4 rounded-2xl bg-forest/5 border border-forest/15 flex items-center justify-between phone:hidden">
        <div>
          <p className="text-sm text-muted font-medium">Total</p>
          <p className="text-sm text-muted">
            ₱{pricePerPax.toLocaleString()} × {participantCount} {participantCount > 1 ? 'joiners' : 'joiner'}
          </p>
        </div>
        <span className="font-display text-2xl font-semibold text-forest">₱{totalPrice.toLocaleString()}</span>
      </div>

      {formError && (
        <p role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          {formError}
        </p>
      )}

      <div className="sheet-actions">
      <p className="hidden phone:block self-center leading-tight">
        <span className="block text-xs text-muted tabular-nums">₱{pricePerPax.toLocaleString()} × {participantCount}</span>
        <span className="font-display text-xl font-semibold text-forest tabular-nums">₱{totalPrice.toLocaleString()}</span>
      </p>
      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors shadow-sm disabled:opacity-50"
      >
        {submitting ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Saving your booking…
          </>
        ) : (
          'Continue to payment'
        )}
      </button>
      </div>
    </form>
    </div>
  );
}
