import type { CSSProperties, ReactNode } from 'react';

/**
 * Loading placeholders. Each page skeleton copies the layout of the content it stands in for,
 * so nothing moves when the data arrives.
 * No 'use client': route loading.tsx files (server) and client pages both render these.
 */

type Tone = 'light' | 'dark';

const TONE: Record<Tone, string> = {
  // On white and sand surfaces.
  light: 'bg-forest/[0.08]',
  // On forest-green surfaces (hero bands, admin "Needs attention", headers).
  dark: 'bg-white/[0.12]',
};

/** One grey block. Size and shape come from className (h-*, w-*, rounded-*). */
export function Skeleton({
  className = '',
  tone = 'light',
  style,
}: {
  className?: string;
  tone?: Tone;
  style?: CSSProperties;
}) {
  // Default corner only when the caller gives none: in Tailwind's CSS order `rounded-md`
  // would win over `rounded`, `rounded-sm` and `rounded-none`.
  const radius = /(^|\s)rounded/.test(className) ? '' : 'rounded-md';
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`block animate-pulse motion-reduce:animate-none ${radius} ${TONE[tone]} ${className}`}
    />
  );
}

/** Lines of text. The last line is shorter, like a real paragraph. */
export function SkeletonText({
  lines = 2,
  className = '',
  lineClassName = 'h-3',
  tone = 'light',
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
  tone?: Tone;
}) {
  return (
    <span aria-hidden="true" className={`block space-y-2 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          tone={tone}
          className={`${lineClassName} ${i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}`}
        />
      ))}
    </span>
  );
}

/**
 * Wraps a skeleton so screen readers hear one "Loading" message instead of empty blocks.
 */
export function SkeletonRegion({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Repeat a placeholder n times. */
export function repeat(n: number, render: (i: number) => ReactNode) {
  return Array.from({ length: n }, (_, i) => render(i));
}
