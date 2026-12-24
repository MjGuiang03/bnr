'use client';

import {
  ColumnChartSkeleton,
  PeopleListSkeleton,
  ShareBarsSkeleton,
  TableSkeleton,
  ValueSkeleton,
} from '@/frontend/components/skeletons/AdminSkeletons';

import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { exportBookingsCsv } from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import { peso, pesoShort } from '@/shared/lib/revenue';
import ColumnChart from '@/frontend/components/admin/ColumnChart';
import LoadError from '@/frontend/components/admin/LoadError';
import { friendlyError } from '@/frontend/lib/friendlyError';
import type { ReportRange as Range } from '@/shared/types';

const RANGE_LABEL: Record<Range, string> = { '30d': '30 days', '90d': '90 days', year: '1 year', all: 'All time' };

export default function AdminReportsPage() {
  const [range, setRange] = useState<Range>('all');
  // The server works out the numbers for one period. While another period loads, the last numbers
  // stay on screen, dimmed, instead of a blank page.
  const { data, error, isValidating, mutate } = useRpc('getReportsSummary', [range], { keepPreviousData: true });
  const loading = !data;
  const switching = !!data && data.range !== range;
  const shown = data?.range ?? range;
  const loadError = error ? friendlyError(error, 'We couldn’t load reports.') : null;
  const [exporting, setExporting] = useState(false);

  const revenue = data?.revenue ?? 0;
  const unpriced = data?.unpriced ?? 0;
  const change = data?.change ?? null;
  const joiners = data?.joiners ?? 0;
  const avgValue = data?.avgValue ?? 0;
  const confirmRate = data?.paidRate ?? null;
  const paidCount = data?.paidCount ?? 0;
  const madeCount = data?.madeCount ?? 0;

  // ── Monthly revenue (real), 6 or 12 months ending this month ──
  const months = data?.months ?? [];
  const monthCount = months.length || (range === 'year' || range === 'all' ? 12 : 6);
  const peak = months.reduce((a, m) => (m.revenue > a.revenue ? m : a), months[0] ?? { revenue: 0, full: '' });
  const monthColumns = months.map((m) => ({
    key: m.key,
    label: m.label,
    value: m.revenue,
    // This month isn't over yet: hatch it so it doesn't read as a drop.
    partial: m.current,
    ariaLabel: `${m.full}${m.current ? ' so far' : ''}: ${peso(m.revenue)} from ${m.count} paid ${m.count === 1 ? 'booking' : 'bookings'}`,
    readout: (
      <>
        <span className="font-medium">{m.full}</span>
        {m.current && <span className="text-muted"> (so far)</span>}
        <span className="text-muted"> · </span>
        <span className="tabular-nums font-medium">{peso(m.revenue)}</span>
        <span className="text-muted tabular-nums"> · {m.count} paid {m.count === 1 ? 'booking' : 'bookings'}</span>
      </>
    ),
  }));

  const routes = data?.routes ?? [];
  const maxRouteRevenue = Math.max(...routes.map((r) => r.revenue), 1);
  const categories = data?.categories ?? [];
  const catTotal = categories.reduce((s, [, v]) => s + v, 0) || 1;
  const coordinators = data?.coordinators ?? [];

  // The CSV is made on the server only when asked for.
  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const csv = await exportBookingsCsv(range);
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `BNR_report_${range}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      toast.error(friendlyError(e, 'We couldn’t export the bookings. Try again.'));
    } finally {
      setExporting(false);
    }
  };

  const card = 'rounded-2xl border border-forest/10 bg-white';
  const dash = loading ? <ValueSkeleton className="h-7 w-20" /> : null;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4">
      {/* ── HEADER ── */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 phone:flex-col phone:items-stretch">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">Analytics & reports</h1>
          <p className="text-sm text-muted mt-0.5">Paid bookings, by the date they were made</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex phone:flex phone:w-full phone:[&>*]:flex-1 rounded-full bg-forest/[0.06] p-1 text-xs font-medium" role="radiogroup" aria-label="Period">
            {(Object.keys(RANGE_LABEL) as Range[]).map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={range === r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-full transition-colors ${range === r ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-forest'}`}
              >
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportCSV}
            disabled={exporting}
            aria-busy={exporting}
            className="inline-flex h-9 items-center gap-1.5 phone:flex-1 phone:justify-center phone:text-sm rounded-full bg-forest px-4 text-xs font-medium text-white hover:bg-forest-light transition-colors disabled:opacity-60"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 phone:hidden rounded-full border border-forest/20 bg-white px-3 text-xs font-medium text-forest hover:bg-forest/5 transition-colors"
          >
            <Printer className="w-4 h-4" /> <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </header>

      {loadError && <LoadError message={loadError} onRetry={() => void mutate()} retrying={isValidating} />}

      <div aria-busy={switching} className={`space-y-5 phone:space-y-4 transition-opacity ${switching ? 'opacity-60' : ''}`}>
      {/* ══ TIER 1: revenue (hero) + supporting numbers ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className={`${card} lg:col-span-3 p-5 phone:p-4`}>
          <p className="text-sm text-muted">Revenue · {RANGE_LABEL[shown].toLowerCase()}</p>
          <p className="font-display text-3xl sm:text-4xl font-medium text-forest tabular-nums mt-1">{loading ? <ValueSkeleton className="h-9 w-44" /> : peso(revenue)}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {change !== null && (
              <span className={`font-medium tabular-nums ${change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {change >= 0 ? '+' : ''}{change}% vs previous {RANGE_LABEL[shown]}
              </span>
            )}
            {peak.revenue > 0 && <span className="text-muted">Best month: {peak.full}</span>}
          </p>
          {!loading && unpriced > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              {unpriced} paid {unpriced === 1 ? 'booking has' : 'bookings have'} no price and {unpriced === 1 ? 'isn’t' : 'aren’t'} counted
            </p>
          )}

          <div className="mt-4">
            {loading ? (
              <ColumnChartSkeleton height={150} columns={monthCount} label="Loading monthly revenue" />
            ) : months.every((m) => m.revenue === 0) ? (
              <p className="rounded-xl bg-sand px-4 py-6 text-center text-xs text-muted">
                No paid bookings in the last {monthCount} months yet. The monthly chart fills in as payments are verified.
              </p>
            ) : (
            <ColumnChart
              key={monthCount}
              columns={monthColumns}
              label={`Paid revenue by month, last ${monthCount} months`}
              height={150}
              formatTick={pesoShort}
              thinLabelsOnPhone
            />
            )}
          </div>
        </div>

        <dl className={`${card} divide-y divide-forest/10 flex flex-col phone:[&>div]:py-3`}>
          {[
            { label: 'Joiners', value: dash ?? joiners.toLocaleString(), sub: `${paidCount} paid bookings` },
            { label: 'Avg. booking value', value: dash ?? peso(avgValue), sub: 'Per paid booking' },
            { label: 'Paid rate', value: dash ?? (confirmRate === null ? '—' : `${confirmRate}%`), sub: `${madeCount} bookings made` },
          ].map((k) => (
            <div key={k.label} className="flex-1 px-4 py-3">
              <dt className="text-xs text-muted">{k.label}</dt>
              <dd className="font-display text-2xl font-medium text-forest tabular-nums mt-0.5">{k.value}</dd>
              <dd className="text-xs text-muted">{k.sub}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ══ TIER 2: where revenue comes from ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`${card} lg:col-span-2 overflow-hidden`}>
          <div className="px-5 py-3 border-b border-forest/10">
            <h2 className="font-display text-lg font-medium text-forest">Routes</h2>
            <p className="text-xs text-muted">Ranked by revenue in this period</p>
          </div>
          {loading ? (
            <TableSkeleton label="Loading routes" columns={['w-40', 'w-10', 'w-10', 'w-12', 'w-24']} rows={5} headClassName="" />
          ) : routes.length === 0 ? (
            <p className="py-12 text-center text-xs text-muted">No adventures yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="stack-table w-full text-left text-sm">
                <thead>
                  <tr className="text-muted">
                    <th className="py-2 pl-5 sm:pl-6 pr-3 font-medium">Route</th>
                    <th className="py-2 pr-3 font-medium text-right">Bookings</th>
                    <th className="py-2 pr-3 font-medium text-right">Joiners</th>
                    <th className="py-2 pr-3 font-medium text-right">Seats filled</th>
                    <th className="py-2 pr-5 sm:pr-6 font-medium text-right w-[30%]">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest/10 border-t border-forest/10">
                  {routes.map((r) => (
                    <tr key={r.id} className="hover:bg-sand/40 transition-colors">
                      <td className="py-2 pl-5 sm:pl-6 pr-3">
                        <div className="font-medium text-sm text-forest truncate max-w-[220px]">{r.title}</div>
                        <div className="text-muted truncate max-w-[220px]">{r.category} · {peso(r.price)}/pax</div>
                      </td>
                      <td data-label="Bookings" className="py-2 pr-3 text-right tabular-nums text-forest">{r.bookings}</td>
                      <td data-label="Joiners" className="py-2 pr-3 text-right tabular-nums text-forest">{r.pax}</td>
                      <td data-label="Seats filled" className="py-2 pr-3 text-right tabular-nums text-forest">{r.occupancy === null ? <span className="text-muted">—</span> : `${r.occupancy}%`}</td>
                      <td data-label="Revenue" className="py-2 pr-5 sm:pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <div className="hidden sm:block h-1.5 flex-1 max-w-[80px] rounded-full bg-forest/10 overflow-hidden">
                            <div className="h-full rounded-full bg-forest" style={{ width: `${(r.revenue / maxRouteRevenue) * 100}%` }} />
                          </div>
                          <span className="tabular-nums font-medium text-sm text-forest w-20 text-right">{peso(r.revenue)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`${card} p-5`}>
          <h2 className="font-display text-base font-medium text-forest">By category</h2>
          <p className="text-xs text-muted">Share of revenue</p>
          {loading ? (
            <ShareBarsSkeleton />
          ) : categories.length === 0 ? (
            <p className="mt-6 text-xs text-muted">No paid bookings in this period</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {categories.map(([cat, value]) => {
                const pct = Math.round((value / catTotal) * 100);
                return (
                  <li key={cat}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-forest">{cat}</span>
                      <span className="tabular-nums text-muted">
                        <span className="font-medium text-forest">{pct}%</span> · {peso(value)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-forest/10 overflow-hidden">
                      <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ══ TIER 3: team (reference) ══ */}
      <section className={`${card} p-5`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium text-forest">Coordinators</h2>
          <span className="text-xs text-muted">From assigned departures, all time</span>
        </div>
        {loading ? (
          <PeopleListSkeleton />
        ) : coordinators.length === 0 ? (
          <p className="mt-3 text-xs text-muted">No coordinators yet</p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y sm:divide-y-0 divide-forest/10">
            {coordinators.map(({ id, name, led, upcoming, guided }) => (
              <li key={id} className="py-2.5 flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest/10 text-xs font-medium text-forest">
                  {name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-forest truncate">{name}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {led} led · {guided} joiners · {upcoming} upcoming
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </main>
  );
}
