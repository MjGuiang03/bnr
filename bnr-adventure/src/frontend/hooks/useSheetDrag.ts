'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { isPhone } from '@/frontend/hooks/usePhone';

interface Options {
  enabled: boolean;
  /** Needs a long, deliberate drag instead of a flick. For sheets holding unsaved input. */
  firm?: boolean;
}

/**
 * Swipe down to close a bottom sheet. The sheet follows the finger and snaps back if let go early.
 * Starts anywhere on the sheet, except where the content under the finger is still scrolled down.
 * On close the sheet keeps its dragged position, so the owner can animate out from there.
 */
export function useSheetDrag(ref: RefObject<HTMLElement | null>, onClose: () => void, { enabled, firm = false }: Options) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    let mode: 'idle' | 'pending' | 'drag' = 'idle';
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let dy = 0;
    let base = 0; // where the sheet already was, if caught while still sliding in

    const onStart = (e: TouchEvent) => {
      mode = 'idle';
      if (!isPhone() || e.touches.length !== 1) return;
      const target = e.target as Element;
      if (target.closest('textarea, select, video, input[type="range"]')) return;
      for (let n: Element | null = target; n && n !== el.parentElement; n = n.parentElement) {
        if (n.scrollTop > 0) return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = e.timeStamp;
      dy = 0;
      mode = 'pending';
    };

    const onMove = (e: TouchEvent) => {
      if (mode === 'idle') return;
      const dx = e.touches[0].clientX - startX;
      dy = e.touches[0].clientY - startY;
      if (mode === 'pending') {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        // Sideways swipes and upward scrolls belong to the content.
        if (dy <= 0 || Math.abs(dx) > dy) {
          mode = 'idle';
          return;
        }
        mode = 'drag';
        base = new DOMMatrix(getComputedStyle(el).transform).m42;
        el.getAnimations().forEach((a) => a.cancel());
        el.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      el.style.transform = `translateY(${Math.max(0, base + dy)}px)`;
    };

    const onEnd = (e: TouchEvent) => {
      if (mode !== 'drag') return;
      mode = 'idle';
      el.style.transition = '';
      const flick = dy > 40 && dy / Math.max(1, e.timeStamp - startTime) > 0.5;
      const far = dy > el.offsetHeight * (firm ? 0.4 : 0.25);
      if (e.type === 'touchend' && (far || (flick && !firm))) {
        close.current();
        return;
      }
      const from = el.style.transform;
      el.style.transform = '';
      el.animate([{ transform: from }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [ref, enabled, firm]);
}
