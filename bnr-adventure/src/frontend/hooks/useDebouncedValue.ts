'use client';

import { useEffect, useState } from 'react';

/**
 * The value once it has stopped changing for `delay` ms. Server-side search uses it, so a request
 * goes out when the user pauses typing, not on every key.
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
