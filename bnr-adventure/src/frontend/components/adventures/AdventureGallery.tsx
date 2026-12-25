'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Adventure } from '@/shared/types';
import { photosOf } from '@/frontend/components/adventures/AdventureCardMedia';
import { usePhone } from '@/frontend/hooks/usePhone';
import { canOptimize } from '@/frontend/lib/images';

type Item = { kind: 'video'; src: string; poster: string } | { kind: 'photo'; src: string };

/**
 * Details-page media. One photo: just the photo.
 * Several photos and/or a video: a main view plus a thumbnail strip
 * (video first), so it's clear there is more to see.
 */
export default function AdventureGallery({ adventure, overlay }: { adventure: Adventure; overlay?: ReactNode }) {
  const photos = photosOf(adventure);
  const items: Item[] = [
    ...(adventure.videoUrl ? [{ kind: 'video' as const, src: adventure.videoUrl, poster: photos[0] }] : []),
    ...photos.map((src) => ({ kind: 'photo' as const, src })),
  ];
  const [active, setActive] = useState(0);
  // Video shape, read from the file once its metadata loads.
  const [orientation, setOrientation] = useState<'landscape' | 'portrait' | null>(null);
  const portrait = current_is_video(items, active) && orientation === 'portrait';
  const current = items[active];
  const multi = items.length > 1;
  const go = (d: number) => setActive((i) => (i + d + items.length) % items.length);

  if (usePhone()) return <SwipeGallery items={items} title={adventure.title} overlay={overlay} />;

  return (
    <div className="lg:h-[460px] flex flex-col gap-3">
      {/* Main view (taller on phones for portrait video) */}
      <div
        className={`group relative flex-1 min-h-0 lg:aspect-auto overflow-hidden rounded-2xl bg-forest/10 text-white ${
          portrait ? 'aspect-[4/5]' : 'aspect-[4/3]'
        }`}
      >
        {current.kind === 'video' ? (
          <>
            {/* Portrait: blurred cover fills the sides, video is shown whole in the middle */}
            {portrait && (
              <img src={current.poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-70" />
            )}
            <video
              key={current.src}
              src={current.src}
              poster={current.poster}
              controls
              muted
              autoPlay
              loop
              playsInline
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.videoWidth && v.videoHeight) setOrientation(v.videoHeight > v.videoWidth ? 'portrait' : 'landscape');
              }}
              className={`absolute inset-0 h-full w-full ${portrait ? 'object-contain' : 'object-cover bg-ink'}`}
            />
          </>
        ) : (
          <img
            key={current.src}
            src={current.src}
            alt={`${adventure.title}${multi ? `, photo ${active + (adventure.videoUrl ? 0 : 1)} of ${photos.length}` : ''}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {overlay && <div className="absolute top-3 left-3 z-20 flex items-center gap-2">{overlay}</div>}

        {multi && (
          <>
            <span className="absolute top-3 right-3 z-20 rounded-full bg-ink/55 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur-sm">
              {active + 1} / {items.length}
            </span>
            {current.kind === 'photo' &&
              [
                { d: -1, Icon: ChevronLeft, label: 'Previous', side: 'left-3' },
                { d: 1, Icon: ChevronRight, label: 'Next', side: 'right-3' },
              ].map(({ d, Icon, label, side }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => go(d)}
                  className={`absolute ${side} top-1/2 -translate-y-1/2 z-20 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-forest shadow-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity`}
                >
                  <Icon className="w-5 h-5" />
                </button>
              ))}
          </>
        )}
      </div>

      {/* Thumbnails */}
      {multi && (
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] shrink-0" role="tablist" aria-label="Photos and video">
          {items.map((it, i) => {
            const thumb = it.kind === 'video' ? it.poster : it.src;
            return (
              <button
                key={it.src + i}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={it.kind === 'video' ? 'Video' : `Photo ${adventure.videoUrl ? i : i + 1}`}
                onClick={() => setActive(i)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl transition-all ${
                  i === active ? 'ring-2 ring-forest ring-offset-2' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {/* A 96 px copy, not the full photo. The main view keeps the full address, which the
                    server-rendered cover in TripGallery already downloaded. */}
                <Image src={thumb} alt="" fill sizes="96px" unoptimized={!canOptimize(thumb)} className="object-cover" />
                {it.kind === 'video' && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/35 text-white">
                    <span className="flex items-center gap-1 rounded-full bg-ink/60 px-2 py-0.5 text-2xs font-semibold">
                      <Play className="w-3 h-3 fill-current" /> Video
                    </span>
                  </span>
                )}
              </button>
              );
          })}
        </div>
      )}
    </div>
  );
}

/** Edge-to-edge slides. Expects a parent with 16px side padding, which it cancels out. */
function SwipeGallery({ items, title, overlay }: { items: Item[]; title: string; overlay?: ReactNode }) {
  const [active, setActive] = useState(0);
  const video = useRef<HTMLVideoElement>(null);

  // The video only plays while its slide is showing.
  useEffect(() => {
    if (items[active]?.kind === 'video') video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative -mx-4 text-white">
      <div
        role="group"
        aria-label="Photos and video"
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {items.map((it, i) => (
          <div key={it.src + i} className="relative aspect-[4/3] w-full shrink-0 snap-center snap-always bg-ink">
            {it.kind === 'video' ? (
              <video
                ref={video}
                src={it.src}
                poster={it.poster}
                controls
                muted
                loop
                playsInline
                preload="metadata"
                className="absolute inset-0 h-full w-full object-contain"
              />
            ) : (
              <img
                src={it.src}
                alt={items.length > 1 ? `${title}, ${i + 1} of ${items.length}` : title}
                loading={i < 2 ? 'eager' : 'lazy'}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>
        ))}
      </div>
      {overlay && <div className="absolute left-4 top-3 flex items-center gap-2">{overlay}</div>}
      {items.length > 1 && (
        <>
          <span className="absolute right-4 top-3 rounded-full bg-ink/60 px-2.5 py-1 text-xs font-semibold tabular-nums">
            {active + 1} / {items.length}
          </span>
          <div aria-hidden="true" className="flex justify-center gap-1.5 pt-3">
            {items.map((it, i) => (
              <span key={it.src + i} className={`h-1.5 rounded-full transition-all ${i === active ? 'w-5 bg-forest' : 'w-1.5 bg-forest/20'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const current_is_video = (items: Item[], i: number) => items[i]?.kind === 'video';
