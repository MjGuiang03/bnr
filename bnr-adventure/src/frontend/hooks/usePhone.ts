'use client';

import { useSyncExternalStore } from 'react';

/** Same range as the `phone:` Tailwind screen and the phone block in globals.css. */
export const PHONE_QUERY = 'screen and (max-width: 768px)';

export const isPhone = () => typeof window !== 'undefined' && window.matchMedia(PHONE_QUERY).matches;
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};

/** True on phone widths. Prefer `phone:` classes; use this only when behaviour differs, not just looks. */
export const usePhone = () => useSyncExternalStore(subscribe, isPhone, () => false);
