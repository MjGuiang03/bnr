'use client';

import { ReactNode, useState } from 'react';
import { niceScale } from '@/shared/lib/revenue';

export interface Column {
  key: string;
  /** Axis label under the column. */
  label: string;
  /** Filled amount. */
  value: number;
  /** Optional capacity: draws a track the fill sits inside (e.g. seats on a departure). */
  track?: number;
  /** Small label above the column, e.g. "12/15". */
  topLabel?: ReactNode;
  /** In-progress period: drawn hatched so it doesn't read as a finished, smaller result. */
  partial?: boolean;
  /** Needs attention: amber fill instead of forest. */
  warn?: boolean;
  /** What a screen reader hears for this column. */
  ariaLabel: string;
  /** Shown in the readout line when this column is selected or hovered. */
  readout: ReactNode;
}

interface Props {
  columns: Column[];
  /** Name of the whole chart, for assistive tech. */
  label: string;
  /** Plot height in px (column labels sit below it). */
  height?: number;
  /** Pass to draw a round-number axis on the right. */
  formatTick?: (n: number) => string;
  /** Column selected at first (defaults to the last one). */
  defaultKey?: string;
  /** On phones, label only every third column (keeps the last one). */
  thinLabelsOnPhone?: boolean;
  /** Line under the readout, e.g. a data caveat. */
  footnote?: ReactNode;
}

const HATCH = (alpha: number) =>
  `repeating-linear-gradient(135deg, rgb(24 58 43 / ${alpha}) 0 2px, transparent 2px 6px)`;

/**
 * Columns you can tap, click, hover or arrow through; the chosen one's numbers show in a
 * readout under the chart, so nothing depends on hover (which never fires on touch).
 */
export default function ColumnChart({ columns, label, height = 176, formatTick, defaultKey, thinLabelsOnPhone, footnote }: Props) {
  const [selected, setSelected] = useState(defaultKey ?? columns[columns.length - 1]?.key);
  const [hovered, setHovered] = useState<string | null>(null);
  const activeKey = hovered ?? selected;
  const active = columns.find((c) => c.key === activeKey) ?? columns[columns.length - 1];

  const rawMax = Math.max(...columns.map((c) => c.track ?? c.value), 0);
  const { top, ticks } = formatTick ? niceScale(rawMax) : { top: Math.max(rawMax, 1), ticks: [] as number[] };
  const pct = (n: number) => `${Math.min(100, (n / top) * 100)}%`;
  const last = columns.length - 1;
  const hasTopLabels = columns.some((c) => c.topLabel !== undefined);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? last : null;
    if (next === null) return;
    e.preventDefault();
    const target = columns[Math.max(0, Math.min(last, next))];
    setSelected(target.key);
    (e.currentTarget.parentElement?.children[Math.max(0, Math.min(last, next))] as HTMLElement | undefined)?.focus();
  };

  return (
    <figure className="m-0">
      <div className="relative" style={{ height: height + 24 }}>
        {/* Axis: round values, baseline solid */}
        {formatTick && (
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height }} aria-hidden>
            {ticks.map((t) => (
              <div
                key={t}
                className={`absolute inset-x-0 border-t ${t === 0 ? 'border-forest/20' : 'border-dashed border-forest/10'}`}
                style={{ bottom: pct(t) }}
              >
                {t > 0 && (
                  <span className="absolute right-0 -translate-y-1/2 bg-white pl-1.5 text-2xs leading-none text-muted tabular-nums">
                    {formatTick(t)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div
          role="group"
          aria-label={label}
          className={`absolute inset-0 flex gap-1 sm:gap-2 ${formatTick ? 'pr-11' : ''}`}
          onPointerLeave={() => setHovered(null)}
        >
          {columns.map((c, i) => {
            const isActive = c.key === activeKey;
            const fill = c.warn
              ? isActive ? 'bg-amber-500' : 'bg-amber-400/80'
              : isActive ? 'bg-forest' : 'bg-forest/25 group-hover:bg-forest/40';
            const fillHeight = c.track ? `${Math.min(100, (c.value / Math.max(c.track, 1)) * 100)}%` : pct(c.value);
            const minVisible = c.value > 0 ? { minHeight: 3 } : undefined;
            const hideLabel = thinLabelsOnPhone && columns.length > 6 && (last - i) % 3 !== 0;
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={c.key === selected}
                aria-label={c.ariaLabel}
                tabIndex={c.key === selected ? 0 : -1}
                onClick={() => setSelected(c.key)}
                onFocus={() => setSelected(c.key)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(c.key)}
                onKeyDown={(e) => onKeyDown(e, i)}
                style={{ minWidth: 0 }}
                className="group flex flex-1 flex-col items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                {/* Percent heights resolve against the content box, so the top padding keeps room for topLabel */}
                <span
                  className="flex w-full flex-col items-center justify-end"
                  style={{ height, paddingTop: hasTopLabels ? 18 : 0 }}
                >
                  <span
                    className="relative w-full max-w-[48px]"
                    style={{ height: c.track ? pct(c.track) : fillHeight, ...(c.track ? undefined : minVisible) }}
                  >
                    {c.topLabel !== undefined && (
                      <span
                        className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap text-2xs leading-none tabular-nums ${isActive ? 'font-medium text-forest' : 'text-muted'}`}
                      >
                        {c.topLabel}
                      </span>
                    )}
                    {c.track ? (
                      <span className="absolute inset-0 overflow-hidden rounded-t-md bg-forest/[0.08]">
                        <span className={`absolute inset-x-0 bottom-0 transition-colors ${fill}`} style={{ height: fillHeight, ...minVisible }} />
                      </span>
                    ) : c.partial && c.value > 0 ? (
                      <span
                        className={`absolute inset-0 rounded-t-md border border-b-0 transition-colors ${isActive ? 'border-forest' : 'border-forest/40'}`}
                        style={{ backgroundImage: HATCH(isActive ? 0.7 : 0.3) }}
                      />
                    ) : (
                      <span className={`absolute inset-0 rounded-t-md transition-colors ${fill}`} />
                    )}
                  </span>
                </span>
                <span
                  className={`flex h-6 items-end text-2xs sm:text-xs leading-none ${isActive ? 'font-medium text-forest' : 'text-muted'} ${hideLabel ? 'phone:invisible' : ''}`}
                >
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <figcaption className="mt-3 min-h-[1.25rem] text-xs text-forest" aria-live="polite">
        {active?.readout}
      </figcaption>
      {footnote && <p className="mt-1 text-2xs text-muted">{footnote}</p>}
    </figure>
  );
}
