'use client';

import AdventureMediaFields from '@/frontend/components/admin/AdventureMediaFields';
import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Trash2, AlertCircle } from 'lucide-react';
import { TripEditorSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';
import { updateAdventure, deleteAdventure } from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import { tripDeleted, tripSaved } from '@/frontend/data/tripCache';
import { Adventure, durationText } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import { useConfirm } from '@/frontend/components/ui/useConfirm';

import { adventureSchema, withPublishRules } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { DriverFields, MeetupFields } from '@/frontend/components/admin/TripLogisticsFields';
import { cleanDrivers, cleanJumpOff, cleanPickups } from '@/frontend/components/admin/tripDraft';
import type { JumpOff, PickupPoint, TripDriver } from '@/shared/types';
export default function AdventureEditPage() {
  const params = useParams<{ id: string }>();
  // The same cached trip as the trip page, so the form opens at once from there.
  const trip = useRpc(params?.id ? 'getAdventureById' : null, [params?.id ?? '']);

  if (trip.data === undefined) {
    if (trip.error) {
      return (
        <div className="p-6">
          <LoadError message={friendlyError(trip.error, 'We couldn’t load this trip.')} onRetry={() => void trip.mutate()} retrying={trip.isValidating} />
        </div>
      );
    }
    return <TripEditorSkeleton />;
  }

  if (!trip.data) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4 text-center">
        <h2 className="font-display text-2xl font-medium text-forest">Expedition not found</h2>
        <p className="text-xs text-muted mt-2 mb-6">This adventure doesn’t exist or was deleted</p>
        <Link
          href="/admin/adventures"
          className="inline-flex rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white"
        >
          Back to adventures
        </Link>
      </div>
    );
  }

  // Keyed by trip, so the form fills once from the trip and a background refresh never overwrites typing.
  return <EditTripForm key={trip.data.id} adventure={trip.data} />;
}

function EditTripForm({ adventure }: { adventure: Adventure }) {
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Media: photos[0] is the cover (saved as imageUrl), the rest go to images.
  const [photos, setPhotos] = useState<string[]>(() => [adventure.imageUrl, ...(adventure.images || [])].filter(Boolean));
  const [videoUrl, setVideoUrl] = useState(adventure.videoUrl || '');
  const [drivers, setDrivers] = useState<TripDriver[]>(adventure.drivers ?? []);
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>(adventure.pickupPoints ?? []);
  const [jumpOff, setJumpOff] = useState<JumpOff>(adventure.jumpOff ?? {});

  const [formData, setFormData] = useState(() => ({
    title: adventure.title || '',
    description: adventure.description || '',
    imageUrl: adventure.imageUrl || '',
    category: adventure.category || 'Hiking',
    price: adventure.price?.toString() || '2500',
    duration: durationText(adventure),
    maxParticipants: adventure.maxParticipants?.toString() || '15',
    difficulty: (adventure.difficulty || 'Moderate') as 'Easy' | 'Moderate' | 'Hard',
    location: adventure.location || '',
    includes: adventure.includes ? adventure.includes.join(', ') : '',
    requirements: adventure.requirements ? adventure.requirements.join(', ') : '',
    featured: !!adventure.featured,
    active: adventure.active !== undefined ? adventure.active : true,
  }));
  const splitList = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean);
  const v = useFormValidation(
    // An active trip needs its Packing & assembly details; a draft (not active) can skip them.
    withPublishRules(
      adventureSchema.pick({ title: true, description: true, category: true, price: true, durationLabel: true, maxParticipants: true, difficulty: true, location: true, includes: true, requirements: true, drivers: true, pickupPoints: true, jumpOff: true, active: true })
    ),
    {
      ...formData,
      durationLabel: formData.duration,
      includes: splitList(formData.includes),
      requirements: splitList(formData.requirements),
      drivers,
      pickupPoints,
      jumpOff,
    }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!v.submit()) return;
    setSaving(true);
    try {
      const saved = await updateAdventure(adventure.id, {
        title: formData.title,
        description: formData.description,
        imageUrl: photos[0] || formData.imageUrl,
        images: photos.slice(1),
        videoUrl, // empty string clears a removed video
        category: formData.category,
        price: Number(String(formData.price).replace(/,/g, '')),
        durationLabel: formData.duration.trim(),
        maxParticipants: Number(formData.maxParticipants),
        difficulty: formData.difficulty,
        location: formData.location,
        includes: splitList(formData.includes),
        requirements: splitList(formData.requirements),
        drivers: cleanDrivers(drivers),
        pickupPoints: cleanPickups(pickupPoints),
        jumpOff: cleanJumpOff(jumpOff),
        featured: formData.featured,
        active: formData.active,
      });
      // The server returns null when nothing was saved (for example, a deleted trip).
      if (!saved) {
        setError('We couldn’t save this trip. Refresh the page and try again.');
        return;
      }
      // The trip page and the admin list show the saved trip at once.
      await tripSaved(saved);
      router.push(`/admin/adventures/${adventure.id}`);
    } catch (err: any) {
      setError(ruleOrFriendlyError(err, 'We couldn’t save this adventure. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!(await confirm({ title: 'Delete this trip?', message: 'It disappears from the site and from this admin list. Its bookings, payments and reviews are kept.', confirmLabel: 'Delete', danger: true }))) return;
    try {
      await deleteAdventure(adventure.id);
      await tripDeleted(adventure.id);
      router.push('/admin/adventures');
    } catch (err: any) {
      setError(ruleOrFriendlyError(err, 'We couldn’t delete this adventure. Try again.'));
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:pb-0 phone:pt-3 phone:space-y-4 font-manrope">
      {/* Top action header */}
      <div className="flex items-center justify-between">
        <Link
          href={`/admin/adventures/${adventure.id}`}
          className="phone:hidden inline-flex items-center gap-2 text-xs font-medium text-forest hover:text-clay transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to trip</span>
        </Link>

        <button
          onClick={handleDelete}
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete expedition</span>
        </button>
      </div>

      <div className="bleed rounded-2xl border border-forest/15 bg-white p-6 sm:p-10 phone:border-b-0 phone:px-4 phone:pb-0 phone:pt-5">
        <div className="mb-6 pb-4 border-b border-gray-100">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            {adventure.title}
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Update pricing, trail duration, gear guidelines, or availability.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5 text-xs">
          <div>
            <label className="block font-medium text-forest mb-1.5">
              Expedition title
            </label>
            <input
              type="text"
              required
              value={formData.title}
              maxLength={120}
              {...v.field('title')}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none focus:border-forest"
            />
            <FieldError {...v.errorProps('title')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-forest mb-1.5">
                Category
              </label>
              <select
                value={formData.category}
                {...v.field('category')}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              >
                <option value="Hiking">Hiking</option>
                <option value="Community">Community</option>
                <option value="Caving">Caving</option>
                <option value="Camping">Camping</option>
                <option value="Waterfalls">Waterfalls</option>
              </select>
              <FieldError {...v.errorProps('category')} />
            </div>

            <div>
              <label className="block font-medium text-forest mb-1.5">
                Difficulty grade
              </label>
              <select
                value={formData.difficulty}
                {...v.field('difficulty')}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              >
                <option value="Easy">Easy (Beginner)</option>
                <option value="Moderate">Moderate (Intermediate)</option>
                <option value="Hard">Hard (Major Trek)</option>
              </select>
              <FieldError {...v.errorProps('difficulty')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-medium text-forest mb-1.5">
                Rate (₱ PHP)
              </label>
              <input
                type="number"
                inputMode="numeric"
                required
                value={formData.price}
                {...v.field('price')}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              />
              <FieldError {...v.errorProps('price')} />
            </div>

            <div>
              <label className="block font-medium text-forest mb-1.5">
                Duration
              </label>
              <input
                type="text"
                placeholder="e.g. 4–6 hrs or 2D/1N"
                value={formData.duration}
                maxLength={40}
                {...v.field('durationLabel')}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              />
              <FieldError {...v.errorProps('durationLabel')} />
            </div>

            <div>
              <label className="block font-medium text-forest mb-1.5">
                Max Pax (Slot Limit)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={formData.maxParticipants}
                {...v.field('maxParticipants')}
                onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              />
              <FieldError {...v.errorProps('maxParticipants')} />
            </div>
          </div>

          <div>
            <label className="block font-medium text-forest mb-1.5">
              Location
            </label>
            <input
              type="text"
              required
              value={formData.location}
              maxLength={120}
              {...v.field('location')}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
            />
            <FieldError {...v.errorProps('location')} />
          </div>

          <AdventureMediaFields
            photos={photos}
            onPhotosChange={setPhotos}
            videoUrl={videoUrl}
            onVideoChange={setVideoUrl}
          />

          <div>
            <label className="block font-medium text-forest mb-1.5">
              Description / Overview
            </label>
            <textarea
              rows={4}
              value={formData.description}
              maxLength={5000}
              {...v.field('description')}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
            />
            <FieldError {...v.errorProps('description')} />
          </div>

          <div>
            <label className="block font-medium text-forest mb-1.5">
              Inclusions (comma-separated)
            </label>
            <input
              type="text"
              value={formData.includes}
              {...v.field('includes')}
              onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
              className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
            />
            <FieldError {...v.errorProps('includes')} />
          </div>

          <div className="space-y-4 border-t border-forest/10 pt-5">
            <div>
              <p className="font-display text-base font-medium text-forest">Packing &amp; assembly</p>
              <p className="text-xs text-muted">
                Joiners see these in their booking. Needed while the trip is active. Untick “Active &amp; Available for Booking” to keep it as a draft.
              </p>
            </div>
            <div>
              <label htmlFor="trip-checklist" className="block font-medium text-forest mb-1.5">
                Packing checklist (comma-separated)
                <span className="block text-xs font-normal text-muted">Also shown on the trip page.</span>
              </label>
              <input
                id="trip-checklist"
                type="text"
                value={formData.requirements}
                {...v.field('requirements')}
                onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
              />
              <FieldError {...v.errorProps('requirements')} />
            </div>
            <MeetupFields pickupPoints={pickupPoints} jumpOff={jumpOff} onPickups={setPickupPoints} onJumpOff={setJumpOff} v={v} />
          </div>

          <div className="border-t border-forest/10 pt-5">
            <DriverFields drivers={drivers} onDrivers={setDrivers} v={v} />
          </div>

          <div className="flex items-center gap-6 pt-2 phone:flex-col phone:items-start phone:gap-0">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="rounded text-forest focus:ring-forest"
              />
              <span className="font-medium text-forest">Active & Available for Booking</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="rounded text-forest focus:ring-forest"
              />
              <span className="font-medium text-forest">Feature on Landing Page</span>
            </label>
          </div>

          <div className="action-bar flex justify-end gap-3 pt-6 border-t border-gray-100">
            <Link
              href={`/admin/adventures/${adventure.id}`}
              className="phone:hidden px-5 py-2.5 rounded-xl border border-forest/20 text-forest font-medium hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 phone:flex-1 rounded-xl bg-forest text-white font-medium hover:bg-forest-light disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving…' : 'Save changes'}</span>
            </button>
          </div>
        </form>
      </div>
      {confirmDialog}
    </main>
  );
}
