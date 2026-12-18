'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Horizontal row of cards that scrolls without touching the scrollbar:
 * - mouse wheel while hovering (hands back to the page at either end)
 * - click and drag with the mouse
 * - arrow buttons
 * Touch and trackpad swipes work natively. Phones get a "See all" link in place of the arrows.
 */
export default function CardRow({ title, seeAllHref, children }: { title: string; seeAllHref: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false });

  const update = () => {
    const el = track.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 2);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);

    // Vertical wheel scrolls the row sideways, until the row hits its end.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // trackpad sideways swipe: native
      const atStart = el.scrollLeft <= 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) return; // let the page scroll
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const arrow =
    'grid h-8 w-8 place-items-center rounded-full border border-forest/20 bg-white text-forest hover:bg-forest/5 disabled:opacity-30 disabled:cursor-default transition-colors';

  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="font-display text-xl font-semibold text-forest">{title}</h2>
        <Link
          href={seeAllHref}
          aria-label={`See all ${title} trips`}
          className="tap hidden phone:inline-flex shrink-0 text-sm font-semibold text-forest"
        >
          See all
        </Link>
        {(canLeft || canRight) && (
          <div className="flex gap-1.5 phone:hidden">
            <button type="button" aria-label={`Scroll ${title} left`} disabled={!canLeft} onClick={() => page(-1)} className={arrow}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" aria-label={`Scroll ${title} right`} disabled={!canRight} onClick={() => page(1)} className={arrow}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={track}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          drag.current = { active: true, startX: e.clientX, startLeft: track.current!.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.active) return;
          const dx = e.clientX - d.startX;
          if (!d.moved && Math.abs(dx) > 5) {
            d.moved = true;
            track.current!.setPointerCapture(e.pointerId);
            track.current!.style.scrollSnapType = 'none';
          }
          if (d.moved) track.current!.scrollLeft = d.startLeft - dx;
        }}
        onPointerUp={(e) => {
          drag.current.active = false;
          if (track.current?.hasPointerCapture(e.pointerId)) track.current.releasePointerCapture(e.pointerId);
          if (track.current) track.current.style.scrollSnapType = '';
        }}
        // A drag must not count as a click on a card's links.
        onClickCapture={(e) => {
          if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 cursor-grab active:cursor-grabbing select-none [scrollbar-width:thin] phone:-mx-4 phone:scroll-px-4 phone:gap-3 phone:px-4 phone:pb-0 phone:[scrollbar-width:none] phone:[&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}
