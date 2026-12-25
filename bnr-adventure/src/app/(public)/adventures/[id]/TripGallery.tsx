'use client';

// The trip's photos and video. AdventureGallery picks its layout by screen width (a swipe strip on
// phones), which the server cannot know. So the server sends the cover photo alone, in a box shaped
// like both layouts, and the gallery takes over once the page runs in the browser. This also keeps
// the wide-screen gallery's autoplaying video out of the first HTML, so phones never download it.
import { useSyncExternalStore } from 'react';
import Image from 'next/image';
import AdventureGallery from '@/frontend/components/adventures/AdventureGallery';
import { photosOf } from '@/frontend/components/adventures/AdventureCardMedia';
import type { Adventure } from '@/shared/types';

const noSubscribe = () => () => {};
/** False in the server render and while the page hydrates, true after. */
const useHydrated = () => useSyncExternalStore(noSubscribe, () => true, () => false);

export default function TripGallery({ adventure }: { adventure: Adventure }) {
  const hydrated = useHydrated();
  if (hydrated) return <AdventureGallery adventure={adventure} />;

  const photos = photosOf(adventure);
  const items = photos.length + (adventure.videoUrl ? 1 : 0);
  return (
    <div className="lg:h-[460px] flex flex-col gap-3">
      <div className="relative flex-1 min-h-0 aspect-[4/3] lg:aspect-auto overflow-hidden rounded-2xl bg-forest/10 phone:-mx-4 phone:rounded-none">
        {/* The largest image above the fold. Same address as the gallery's, so it is downloaded once. */}
        <Image
          src={photos[0]}
          alt={adventure.title}
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="object-cover"
        />
      </div>
      {/* Room for the thumbnails (wide screens) or the dots (phones) the gallery adds. */}
      {items > 1 && <div aria-hidden="true" className="h-16 shrink-0 phone:h-1.5" />}
    </div>
  );
}
