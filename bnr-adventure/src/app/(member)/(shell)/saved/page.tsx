'use client';

import { toast } from 'sonner';
import { SavedGridSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

import { memo, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Bookmark,
  Heart,
  Compass,
  MapPin,
  Clock,
  Users,
  ArrowRight,
  Trash2,
  Mountain,
} from 'lucide-react';
import { useRpc } from '@/frontend/data/hooks';
import { useSavedTrips } from '@/frontend/hooks/useSavedTrips';
import { useClientList } from '@/frontend/hooks/useClientList';
import Pagination from '@/frontend/components/ui/Pagination';
import LoadError from '@/frontend/components/admin/LoadError';
import { friendlyError } from '@/frontend/lib/friendlyError';
import { canOptimize } from '@/frontend/lib/images';
import { CARDS_PER_PAGE } from '@/shared/config/pagination';
import { Adventure, durationText } from '@/shared/types';

export default function SavedExpeditionsPage() {
  // The open trips are the same cached read as /home and Explore; the saved ids are shared with every
  // trip card's heart, so a trip saved anywhere shows here at once.
  const { data: trips, error: tripsError, mutate: reloadTrips, isValidating } = useRpc('getAllAdventures', [true]);
  const { savedIds, toggle, loading: savedLoading } = useSavedTrips();
  const listRef = useRef<HTMLDivElement>(null);

  const savedAdventures = useMemo(() => {
    const saved = new Set(savedIds);
    return (trips ?? []).filter((a) => saved.has(a.id));
  }, [trips, savedIds]);
  const paged = useClientList(savedAdventures, { pageSize: CARDS_PER_PAGE });
  const loading = (!trips && !tripsError) || savedLoading;

  // The card leaves the list before the server answers; it comes back if the save fails.
  const handleRemove = useCallback(
    (adventure: Adventure) => {
      toggle(adventure.id)
        .then(() =>
          toast('Removed from saved trips', {
            description: adventure.title,
            // Undo toggles the trip back into the saved list.
            action: { label: 'Undo', onClick: () => void toggle(adventure.id).catch(() => {}) },
          })
        )
        .catch(() => toast.error('We couldn’t remove that trip. Try again.'));
    },
    [toggle]
  );

  return (
    <main className="text-forest flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8 phone:p-4 phone:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:hidden">
        <div>
          <p className="text-xs font-semibold text-clay">
            Saved trails
          </p>
          <h1 className="font-display text-3xl font-semibold text-forest tracking-tight mt-1">
            Saved expeditions
          </h1>
          <p className="text-xs text-muted mt-1">
            Bookmark mountain summits, coastal drives, and caves you plan to join on upcoming weekends.
          </p>
        </div>

        <Link
          href="/adventures"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Compass className="w-4 h-4 text-moss" />
          Browse all trails
        </Link>
      </div>

      {tripsError && !trips ? (
        <LoadError
          message={friendlyError(tripsError, 'We couldn’t load your saved trips.')}
          onRetry={() => void reloadTrips()}
          retrying={isValidating}
        />
      ) : loading ? (
        <SavedGridSkeleton />
      ) : savedAdventures.length === 0 ? (
        <div className="bg-white rounded-2xl border border-forest/10 p-16 phone:px-6 phone:py-10 text-center shadow-sm max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-full bg-forest/8 flex items-center justify-center mx-auto mb-4">
            <Bookmark className="w-7 h-7 text-forest/40" />
          </div>
          <h3 className="font-display text-xl font-semibold text-forest mb-2">
            Your trail bucket list is empty
          </h3>
          <p className="text-xs text-muted leading-relaxed mb-6">
            Tap the heart icon on any expedition card while browsing to save trails here for future trip planning.
          </p>
          <Link
            href="/adventures"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-deep transition-colors"
          >
            <Mountain className="w-4 h-4 text-moss" />
            Explore open trails
          </Link>
        </div>
      ) : (
        <div>
          <div
            ref={listRef}
            tabIndex={-1}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 phone:grid-cols-1 phone:gap-4 focus:outline-none"
          >
            {paged.rows.map((adv) => (
              <SavedCard key={adv.id} adventure={adv} onRemove={handleRemove} />
            ))}
          </div>
          <Pagination
            page={paged.page}
            pageSize={paged.pageSize}
            total={paged.total}
            onPageChange={paged.setPage}
            listRef={listRef}
            noun="saved trips"
            className="mt-6"
          />
        </div>
      )}
    </main>
  );
}

/** One saved trip. Memoized: removing a trip or turning a page re-renders only the cards that change. */
const SavedCard = memo(function SavedCard({
  adventure: adv,
  onRemove,
}: {
  adventure: Adventure;
  onRemove: (adventure: Adventure) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden shadow-sm transition-colors flex flex-col justify-between">
      <div>
        <div className="relative h-48 phone:h-44 bg-forest/10 overflow-hidden">
          {/* Resized by next/image for the card's width, and loaded only when it is about to show. */}
          {adv.imageUrl && (
            <Image
              src={adv.imageUrl}
              alt={adv.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1023px) 50vw, 368px"
              unoptimized={!canOptimize(adv.imageUrl)}
              className="object-cover"
            />
          )}
          <button
            type="button"
            onClick={() => onRemove(adv)}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-rose-50 text-rose-600 shadow-sm transition-colors"
            title="Remove from saved"
            aria-label={`Remove ${adv.title} from saved`}
          >
            <Heart className="w-4 h-4 fill-rose-600" />
          </button>
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-forest/85 text-moss text-xs font-semibold">
            {adv.category}
          </span>
        </div>

        <div className="p-5 space-y-3 phone:p-4 phone:space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-sand text-forest font-semibold text-xs">
              {adv.difficulty}
            </span>
            <span className="text-muted flex items-center gap-1 truncate max-w-[150px] phone:max-w-[230px]">
              <MapPin className="w-3.5 h-3.5 text-clay shrink-0" />
              {adv.location}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-forest leading-snug">
            {adv.title}
          </h3>

          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {durationText(adv)}
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Max {adv.maxParticipants} pax
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 pt-4 phone:px-4 phone:py-3 border-t border-forest/10 flex items-center justify-between gap-2 phone:flex-col phone:items-stretch phone:gap-2.5">
        <div className="phone:flex phone:items-baseline phone:gap-2">
          <span className="text-xs font-semibold text-muted block">
            Rate
          </span>
          <span className="font-display font-semibold text-lg text-forest">
            ₱{adv.price.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRemove(adv)}
            className="phone:hidden p-2 rounded-full border border-forest/15 text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Remove"
            aria-label={`Remove ${adv.title} from saved`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <Link
            href={`/adventures/${adv.id}?book=1`}
            className="inline-flex phone:min-h-[48px] phone:flex-1 phone:justify-center phone:text-base items-center gap-1.5 px-4 py-2 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-semibold transition-colors"
          >
            Book Now <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
});
