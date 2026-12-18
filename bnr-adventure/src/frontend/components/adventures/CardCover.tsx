'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';

const FALLBACK = 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200';

/**
 * Card background: the cover photo. If the trip has a video, it plays muted
 * while the card is hovered with a mouse, and fades back to the photo on leave.
 * Fills its (relative) parent; the parent needs the `group` class.
 */
export default function CardCover({ imageUrl, videoUrl, alt }: { imageUrl?: string; videoUrl?: string; alt: string }) {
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
      <img
        src={imageUrl || FALLBACK}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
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
