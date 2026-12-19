import type { ReactNode } from 'react';
import { Skeleton, SkeletonRegion, SkeletonText, repeat } from '@/frontend/components/ui/Skeleton';

/*
 * Skeletons for the admin console. Page headers and filters stay real while data loads,
 * so most of these replace only the list, table or chart that waits for data.
 */

const card = 'rounded-2xl border border-forest/10 bg-white';

/* ── Tables ────────────────────────────────────────────────────────────────── */

/**
 * Rows for an admin table. Desktop draws table rows; phones draw stacked rows,
 * like the real `stack-table` does. `columns` holds a width class per column.
 */
export function TableSkeleton({
  label,
  columns,
  rows = 6,
  headClassName = 'bg-sand/70 border-b border-forest/10',
  firstColumnAvatar = false,
}: {
  label: string;
  columns: string[];
  rows?: number;
  headClassName?: string;
  firstColumnAvatar?: boolean;
}) {
  return (
    <SkeletonRegion label={label}>
      <table className="w-full phone:hidden">
        <thead>
          <tr className={headClassName}>
            {columns.map((_, c) => (
              <th key={c} className="py-3 px-5 text-left">
                <Skeleton className="h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-forest/5">
          {repeat(rows, (r) => (
            <tr key={r}>
              {columns.map((w, c) => (
                <td key={c} className="py-3 px-5">
                  {c === 0 ? (
                    <div className="flex items-center gap-3">
                      {firstColumnAvatar && <Skeleton className="w-8 h-8 rounded-full shrink-0" />}
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className={`h-3.5 ${w}`} />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ) : (
                    <Skeleton className={`h-3.5 ${w}`} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="hidden phone:block divide-y divide-forest/10">
        {repeat(Math.min(rows, 4), (r) => (
          <li key={r} className="p-4 space-y-2.5">
            <div className="flex items-center gap-3">
              {firstColumnAvatar && <Skeleton className="w-8 h-8 rounded-full shrink-0" />}
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
            {repeat(Math.min(columns.length - 1, 3), (i) => (
              <div key={i} className="flex items-center justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

/* ── Shell (admin layout, while access is checked) ─────────────────────────── */

/** Generic admin page body: title, filter bar, table. Used by admin/loading.tsx too. */
export function AdminContentSkeleton() {
  return (
    <SkeletonRegion label="Loading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 phone:hidden">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {repeat(4, (i) => (
          <div key={i} className={`${card} px-4 py-3 space-y-2`}>
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-14" />
          </div>
        ))}
      </div>
      <div className={`${card} overflow-hidden`}>
        <TableSkeleton label="Loading" columns={['w-40', 'w-32', 'w-20', 'w-24', 'w-16']} rows={6} />
      </div>
    </SkeletonRegion>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-sand flex flex-col font-manrope">
      <header className="sticky top-0 z-40 bg-forest h-12 flex items-center px-4 sm:px-6 border-b border-white/10 phone:hidden">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton tone="dark" className="w-7 h-7 rounded-full" />
            <Skeleton tone="dark" className="h-4 w-24" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton tone="dark" className="h-7 w-28 rounded-full hidden sm:block" />
            <Skeleton tone="dark" className="h-7 w-24 rounded-full" />
            <Skeleton tone="dark" className="h-7 w-20 rounded-full" />
          </div>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden lg:flex sticky top-12 h-[calc(100dvh-3rem)] w-56 shrink-0 bg-forest-night flex-col justify-between p-3 border-r border-white/10 phone:hidden">
          <div className="space-y-3">
            {[4, 3, 4].map((items, s) => (
              <div key={s} className={s > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
                <Skeleton tone="dark" className="h-3 w-24 mx-2.5 mb-2" />
                {repeat(items, (i) => (
                  <div key={i} className="flex items-center gap-2.5 px-2.5 py-1.5">
                    <Skeleton tone="dark" className="w-3.5 h-3.5 rounded" />
                    <Skeleton tone="dark" className="h-3 w-24" />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="pt-2.5 border-t border-white/15 space-y-2 mt-2.5">
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5 border border-white/10">
              <Skeleton tone="dark" className="w-9 h-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton tone="dark" className="h-3 w-20" />
                <Skeleton tone="dark" className="h-3 w-16" />
              </div>
            </div>
            <Skeleton tone="dark" className="h-8 w-full rounded-xl" />
          </div>
        </aside>
        <div className="flex-1 min-w-0">
          <AdminContentSkeleton />
        </div>
      </div>
    </div>
  );
}

/* ── Dashboard + reports ───────────────────────────────────────────────────── */

/** Rows of the dark "Needs attention" card. */
export function AttentionListSkeleton() {
  return (
    <SkeletonRegion label="Checking what needs attention" className="mt-3 space-y-1.5">
      {repeat(3, (i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl bg-white/[0.07] px-4 py-2.5">
          <Skeleton tone="dark" className="h-7 w-10" />
          <div className="flex-1 space-y-1.5">
            <Skeleton tone="dark" className="h-3.5 w-2/3" />
            <Skeleton tone="dark" className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Column chart placeholder. `height` matches the real chart box in px. */
export function ColumnChartSkeleton({ height, columns = 8, label }: { height: number; columns?: number; label: string }) {
  // Fixed heights so the server and client render the same markup.
  const bars = [55, 80, 40, 95, 65, 30, 75, 50, 85, 45, 70, 60];
  return (
    <SkeletonRegion label={label}>
      <div className="flex items-end gap-2" style={{ height }}>
        {repeat(columns, (i) => (
          <Skeleton key={i} className="flex-1 rounded-t-md rounded-b-none" style={{ height: `${bars[i % bars.length]}%` }} />
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {repeat(columns, (i) => (
          <span key={i} className="flex-1 flex justify-center">
            <Skeleton className="h-2.5 w-8" />
          </span>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** A big number (revenue, KPI) while it loads. */
export function ValueSkeleton({ className = 'h-8 w-28' }: { className?: string }) {
  return <Skeleton className={`inline-block align-middle ${className}`} />;
}

/** Category share bars on the reports page. */
export function ShareBarsSkeleton() {
  return (
    <SkeletonRegion label="Loading categories" className="mt-4 space-y-3">
      {repeat(4, (i) => (
        <div key={i}>
          <div className="flex items-baseline justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="mt-1.5 h-2 w-full rounded-full" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Coordinator list on the reports page. */
export function PeopleListSkeleton() {
  return (
    <SkeletonRegion label="Loading coordinators" className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
      {repeat(3, (i) => (
        <div key={i} className="py-2.5 flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Dashboard "Adventures" mini-list. */
export function MiniTripListSkeleton() {
  return (
    <SkeletonRegion label="Loading adventures" className="space-y-2.5">
      {repeat(4, (i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-2.5 w-1/2" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Dashboard "Announcements" mini-list. */
export function MiniTextListSkeleton() {
  return (
    <SkeletonRegion label="Loading announcements" className="mt-2 divide-y divide-forest/10">
      {repeat(3, (i) => (
        <div key={i} className="py-2 space-y-1.5">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-2.5 w-full" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/* ── Trips & departures ────────────────────────────────────────────────────── */

const tripGrid = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 phone:grid-cols-1 phone:gap-3';

/** Trip cards on the "Routes" tab of /admin/adventures. */
export function AdminTripCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading trips" className={tripGrid}>
      {repeat(count, (i) => (
        <div key={i} className="bg-white rounded-2xl border border-forest/10 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="relative h-32">
              <Skeleton className="absolute inset-0 rounded-none" />
              <div className="absolute top-3 left-3 flex gap-1.5">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <Skeleton className="absolute top-3 right-3 h-6 w-16 rounded-full" />
            </div>
            <div className="px-4 py-3 space-y-3">
              <div className="space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <div className="flex gap-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-forest/10 px-4 py-3">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-9 w-24 rounded-lg" />
              <Skeleton className="h-9 w-9 rounded-lg" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Departure cards on the "Batches" tab of /admin/adventures. */
export function BatchCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading departures" className={tripGrid}>
      {repeat(count, (i) => (
        <div key={i} className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-3 w-32 mb-4" />
            <div className="space-y-1.5 mb-6">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-12" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          </div>
          <div className="pt-4 border-t border-forest/10 flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** /admin/adventures/[id]: the edit-trip form. */
export function TripEditorSkeleton() {
  const field = (w = 'w-full') => (
    <div className="space-y-1.5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className={`h-11 ${w} rounded-xl`} />
    </div>
  );
  return (
    <SkeletonRegion label="Loading trip" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:pb-0 phone:pt-3 phone:space-y-4 font-manrope">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-36 phone:hidden" />
        <Skeleton className="h-8 w-36 rounded-xl" />
      </div>
      <div className="bleed rounded-2xl border border-forest/15 bg-white p-6 sm:p-10 phone:border-b-0 phone:px-4 phone:pb-0 phone:pt-5">
        <div className="mb-6 pb-4 border-b border-gray-100 space-y-2">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-5">
          {field()}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field()}
            {field()}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {field()}
            {field()}
            {field()}
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className="flex justify-end gap-2">
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}

/* ── Other admin lists ─────────────────────────────────────────────────────── */

/** Announcement cards on /admin/announcements. */
export function AnnouncementListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading announcements" className="space-y-4">
      {repeat(count, (i) => (
        <div key={i} className="rounded-2xl border border-forest/10 p-6 phone:p-4 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-3 w-28" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-5 w-1/2 mt-4" />
          <SkeletonText lines={2} className="mt-3" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Video cards on /admin/videos. */
export function VideoGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading videos" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 phone:grid-cols-1 phone:gap-4">
      {repeat(count, (i) => (
        <div key={i} className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="px-5 py-3 border-t border-forest/10 flex justify-end gap-2">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** /admin/settings: three form sections. */
export function AdminSettingsSkeleton() {
  const field = (key: number) => (
    <div key={key} className="space-y-1.5">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
  );
  const section = (title: string, body: ReactNode) => (
    <section className="bg-white rounded-2xl border border-forest/10 p-5 phone:p-4 space-y-5">
      <div className="space-y-1.5">
        <Skeleton className={`h-5 ${title}`} />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      {body}
    </section>
  );
  return (
    <SkeletonRegion label="Loading settings" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      <div className="space-y-2 phone:hidden">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-[28rem] max-w-full" />
      </div>
      {section('w-48', <div className="grid sm:grid-cols-2 gap-4">{repeat(4, field)}</div>)}
      {section(
        'w-36',
        <>
          <div className="grid sm:grid-cols-2 gap-4">{repeat(4, field)}</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {repeat(4, (i) => <Skeleton key={i} className="aspect-square w-full rounded-xl" />)}
          </div>
        </>,
      )}
      {section(
        'w-32',
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>,
      )}
    </SkeletonRegion>
  );
}
