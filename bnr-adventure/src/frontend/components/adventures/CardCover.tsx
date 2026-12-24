'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { canOptimize } from '@/frontend/lib/images';

const FALLBACK = 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200';

/**
 * Card background: the cover photo. If the trip has a video, it plays muted
 * while the card is hovered with a mouse, and fades back to the photo on leave.
 * Fills its (relative) parent; the parent needs the `group` class.
 * `sizes` is the card's width at each screen size, so phones get a smaller photo. `eager` is for a card
 * that shows above the fold: it loads at once, with high priority, instead of when scrolled near.
 */
export default function CardCover({
  imageUrl,
  videoUrl,
  alt,
  sizes = '(max-width: 768px) 85vw, (max-width: 1024px) 50vw, 440px',
  eager = false,
}: {
  imageUrl?: string;
  videoUrl?: string;
  alt: string;
  sizes?: string;
  eager?: boolean;
}) {
  const src = imageUrl || FALLBACK;
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const card = wrap.current?.parentElement;
    const v = video.current;
    if (!card || !v) return;
    // Hover only on real pointers, and never for reduced-motion users.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const enter = () => {
      v.play().then(() => setPlaying(true)).catch(() => {});
    };
    const leave = () => {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    };
    card.addEventListener('mouseenter', enter);
    card.addEventListener('mouseleave', leave);
    return () => {
      card.removeEventListener('mouseenter', enter);
      card.removeEventListener('mouseleave', leave);
    };
  }, [videoUrl]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        // Links from other sites skip the optimizer; only hosts in next.config.js remotePatterns can use it.
        unoptimized={!canOptimize(src)}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
      {videoUrl && (
        <>
          <video
            ref={video}
            src={videoUrl}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              playing ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {/* Tells people the card has a video to hover for */}
          <span
            className={`absolute top-4 right-4 z-20 grid h-8 w-8 place-items-center rounded-full bg-ink/55 backdrop-blur-sm transition-opacity ${
              playing ? 'opacity-0' : 'opacity-100'
            }`}
            title="Has video"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span className="sr-only">Has video</span>
          </span>
        </>
      )}
    </div>
  );
}
