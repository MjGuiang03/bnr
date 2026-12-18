'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, Images } from 'lucide-react';
import { Adventure } from '@/shared/types';

const FALLBACK = 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200';

export type MediaLayout = 'single' | 'gallery' | 'video';

/** Which card layout an adventure gets, based on what the admin uploaded. */
export function mediaLayout(adv: Adventure): MediaLayout {
  if (adv.videoUrl) return 'video';
  if ((adv.images?.length || 0) > 0) return 'gallery';
  return 'single';
}

export function photosOf(adv: Adventure): string[] {
  return [adv.imageUrl || FALLBACK, ...(adv.images || [])].filter(Boolean);
}

/**
 * Background media for a trip card. Fills its (relative) parent.
 * - single: one photo
 * - gallery: swipeable photos with arrows and dots
 * - video: muted looping video that plays while on screen, cover photo as poster
 */
export default function AdventureCardMedia({ adventure }: { adventure: Adventure }) {
  const layout = mediaLayout(adventure);
  const photos = photosOf(adventure);

  if (layout === 'video') return <VideoMedia src={adventure.videoUrl!} poster={photos[0]} photoCount={photos.length} />;
  if (layout === 'gallery') return <GalleryMedia photos={photos} title={adventure.title} />;
  return (
    <img
      src={photos[0]}
      alt={adventure.title}
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
    />
  );
}

function GalleryMedia({ photos, title }: { photos: string[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + photos.length) % photos.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={`${title}, photo ${i + 1} of ${photos.length}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            className="h-full w-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>

      {/* Arrows: shown on hover (always reachable by keyboard) */}
      <div className="absolute inset-x-3 top-[38%] z-20 flex justify-between pointer-events-none">
        {[
          { dir: -1, Icon: ChevronLeft, label: 'Previous photo' },
          { dir: 1, Icon: ChevronRight, label: 'Next photo' },
        ].map(({ dir, Icon, label }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            onClick={() => go(index + dir)}
            className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full bg-white/85 text-forest shadow-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
      </div>

      {/* Photo position */}
      <span className="absolute top-4 right-4 z-20 inline-flex items-center gap-1 rounded-full bg-ink/55 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur-sm">
        <Images className="w-3.5 h-3.5" aria-hidden="true" /> {index + 1}/{photos.length}
      </span>
    </>
  );
}

function VideoMedia({ src, poster, photoCount }: { src: string; poster: string; photoCount: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  // Autoplay only while the card is on screen, and never for reduced-motion users.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !userPaused) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.4 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [userPaused]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      setUserPaused(false);
      v.play().catch(() => {});
    } else {
      setUserPaused(true);
      v.pause();
    }
  };

  return (
    <>
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {photoCount > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ink/55 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur-sm">
            <Images className="w-3.5 h-3.5" aria-hidden="true" /> {photoCount}
          </span>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause video' : 'Play video'}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-forest shadow-md hover:bg-white transition-colors"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          Video
        </button>
      </div>
    </>
  );
}
