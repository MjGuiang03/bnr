'use client';

import {
  ColumnChartSkeleton,
  PeopleListSkeleton,
  ShareBarsSkeleton,
  TableSkeleton,
  ValueSkeleton,
} from '@/frontend/components/skeletons/AdminSkeletons';

import { useState, useEffect } from 'react';
import { Download, Printer } from 'lucide-react';
import { getAllAdventures, getAllBookings, getAllUsers, getAllDepartureBatches } from '@/frontend/data/client';
import { isPaid, bookingTotal, joinersOf as paxOf, madeAt as madeOn, sumRevenue, monthlyRevenue, peso, pesoShort } from '@/shared/lib/revenue';
import ColumnChart from '@/frontend/components/admin/ColumnChart';
import LoadError from '@/frontend/components/admin/LoadError';
import { friendlyError } from '@/frontend/lib/friendlyError';
import { Adventure, Booking, User, DepartureBatch } from '@/shared/types';

type Range = '30d' | '90d' | 'year' | 'all';
const RANGE_DAYS: Record<Range, number | null> = { '30d': 30, '90d': 90, year: 365, all: null };
const RANGE_LABEL: Record<Range, string> = { '30d': '30 days', '90d': '90 days', year: '1 year', all: 'All time' };
const DAY = 86400000;

export default function AdminReportsPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<Range>('all');
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = () => {
    setLoading(true);
    setLoadError(null);
    return Promise.all([
      getAllAdventures(false),
      getAllBookings(),
      getAllUsers(),
      getAllDepartureBatches().catch(() => [] as DepartureBatch[]),
    ])
      .then(([advs, bks, usrs, bts]) => {
        setAdventures(advs);
        setBookings(bks);
        setUsers(usrs);
        setBatches(bts);
      })
      .catch((e) => {
        console.error(e);
        setLoadError(friendlyError(e, 'We couldn’t load reports.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  // ── Period filter: by when the booking was made ──
  const now = Date.now();
  const days = RANGE_DAYS[range];
  const madeAt = (b: Booking) => madeOn(b).getTime();
  const inRange = days === null ? bookings : bookings.filter((b) => now - madeAt(b) <= days * DAY);
  const inPrevRange =
    days === null ? [] : bookings.filter((b) => now - madeAt(b) > days * DAY && now - madeAt(b) <= 2 * days * DAY);

  const paid = inRange.filter(isPaid);
  const { total: revenue, unpriced } = sumRevenue(paid);
  const pricedCount = paid.length - unpriced;
  const prevRevenue = sumRevenue(inPrevRange.filter(isPaid)).total;
  const change = days !== null && prevRevenue > 0 ? Math.round(((revenue - prevRevenue) / prevRevenue) * 100) : null;
  const joiners = paid.reduce((s, b) => s + paxOf(b), 0);
  const avgValue = pricedCount ? revenue / pricedCount : 0;
  const confirmRate = inRange.length ? Math.round((paid.length / inRange.length) * 100) : null;

  // ── Monthly revenue (real), 6 or 12 months ending this month ──
  const monthCount = range === 'year' || range === 'all' ? 12 : 6;
  const months = monthlyRevenue(bookings, monthCount);
  const peak = months.reduce((a, m) => (m.revenue > a.revenue ? m : a), months[0]);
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

  // ── Per route ──
  const advFor = (b: Booking) => adventures.find((a) => a.id === b.adventureId || a.title === b.adventureTitle);
  const routes = adventures
    .map((adv) => {
      const list = paid.filter((b) => b.adventureId === adv.id || b.adventureTitle === adv.title);
      const advBatches = batches.filter((t) => t.adventureId === adv.id && t.status !== 'cancelled');
      const capacity = advBatches.reduce((s, t) => s + (t.maxCapacity || 0), 0);
      const filled = advBatches.reduce((s, t) => s + (t.bookedSlots || 0), 0);
      return {
        adv,
        bookings: list.length,
        pax: list.reduce((s, b) => s + paxOf(b), 0),
        revenue: sumRevenue(list).total,
        occupancy: capacity > 0 ? Math.min(100, Math.round((filled / capacity) * 100)) : null,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
  const maxRouteRevenue = Math.max(...routes.map((r) => r.revenue), 1);

  // ── Per category ──
  const catMap: Record<string, number> = {};
  paid.forEach((b) => {
    const cat = advFor(b)?.category || 'Other';
    catMap[cat] = (catMap[cat] || 0) + (bookingTotal(b) ?? 0);
  });
  const categories = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const catTotal = categories.reduce((s, [, v]) => s + v, 0) || 1;

  // ── Coordinators: from their assigned departures ──
  const coordinators = users
    .filter((u) => u.role === 'COORDINATOR')
    .map((u) => {
      const mine = batches.filter((t) => t.coordinatorId === u.id && t.status !== 'cancelled');
      const led = mine.filter((t) => t.status === 'completed' || new Date(t.departureDate).getTime() < now);
      return {
        user: u,
        led: led.length,
        upcoming: mine.length - led.length,
        guided: led.reduce((s, t) => s + (t.bookedSlots || 0), 0),
      };
    })
    .sort((a, b) => b.led - a.led || b.upcoming - a.upcoming);

  const handleExportCSV = () => {
    const headers = ['Booking ID', 'Adventure', 'Booked on', 'Trip date', 'Pax', 'Status', 'Total (PHP)'];
    const rows = inRange.map((b) => [
      b.id,
      `"${b.adventureTitle.replace(/"/g, '""')}"`,
      (b.createdAt || '').slice(0, 10),
      b.date,
      paxOf(b),
      b.status,
      bookingTotal(b) ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `BNR_report_${range}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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
            className="inline-flex h-9 items-center gap-1.5 phone:flex-1 phone:justify-center phone:text-sm rounded-full bg-forest px-4 text-xs font-medium text-white hover:bg-forest-light transition-colors"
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

      {loadError && <LoadError message={loadError} onRetry={loadData} retrying={loading} />}

      {/* ══ TIER 1: revenue (hero) + supporting numbers ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className={`${card} lg:col-span-3 p-5 phone:p-4`}>
          <p className="text-sm text-muted">Revenue · {RANGE_LABEL[range].toLowerCase()}</p>
          <p className="font-display text-3xl sm:text-4xl font-medium text-forest tabular-nums mt-1">{loading ? <ValueSkeleton className="h-9 w-44" /> : peso(revenue)}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {change !== null && (
              <span className={`font-medium tabular-nums ${change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {change >= 0 ? '+' : ''}{change}% vs previous {RANGE_LABEL[range]}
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
            { label: 'Joiners', value: dash ?? joiners.toLocaleString(), sub: `${paid.length} paid bookings` },
            { label: 'Avg. booking value', value: dash ?? peso(avgValue), sub: 'Per paid booking' },
            { label: 'Paid rate', value: dash ?? (confirmRate === null ? '—' : `${confirmRate}%`), sub: `${inRange.length} bookings made` },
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
                    <tr key={r.adv.id} className="hover:bg-sand/40 transition-colors">
                      <td className="py-2 pl-5 sm:pl-6 pr-3">
                        <div className="font-medium text-sm text-forest truncate max-w-[220px]">{r.adv.title}</div>
                        <div className="text-muted truncate max-w-[220px]">{r.adv.category} · {peso(r.adv.price)}/pax</div>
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
            {coordinators.map(({ user, led, upcoming, guided }) => (
              <li key={user.id} className="py-2.5 flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest/10 text-xs font-medium text-forest">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-forest truncate">{user.name}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {led} led · {guided} joiners · {upcoming} upcoming
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
