'use client';

import {
  AttentionListSkeleton,
  ColumnChartSkeleton,
  MiniTextListSkeleton,
  MiniTripListSkeleton,
  TableSkeleton,
  ValueSkeleton,
} from '@/frontend/components/skeletons/AdminSkeletons';
import { Skeleton } from '@/frontend/components/ui/Skeleton';

import { useState } from 'react';
import Link from 'next/link';
import { Mountain, CreditCard, Users, Megaphone, Plus, ArrowRight, MapPin, RefreshCw, CheckCircle2, AlertTriangle, CalendarClock, FileSignature, Wallet } from 'lucide-react';
import { updateBookingStatus } from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import { peso } from '@/shared/lib/revenue';
import { daysBetween } from '@/shared/lib/tripDate';
import ColumnChart, { Column } from '@/frontend/components/admin/ColumnChart';
import LoadError from '@/frontend/components/admin/LoadError';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import type { Booking, DashboardSummary } from '@/shared/types';

const localDay = (date: string) => new Date(date.slice(0, 10) + 'T00:00:00');

// Shown while the first answer loads; the skeletons cover every number.
const EMPTY: DashboardSummary = {
  today: '',
  revenue: { monthToDate: 0, change: null, dayOfMonth: 1, allTime: 0, unpriced: 0 },
  bookings: { total: 0, paid: 0, completed: 0, confirmed: 0, pending: 0, cancelled: 0 },
  trips: { total: 0, active: 0, preview: [] },
  users: { total: 0, explorers: 0, coordinators: 0 },
  attention: { slipsToReview: 0, oldestSlipAt: null, departuresThisWeek: 0, nextDepartureTitle: null, missingWaivers: 0, missingWaiversSoon: 0 },
  upcomingDepartures: [],
  recentBookings: [],
  announcements: [],
};

export default function AdminOverviewPage() {
  // One request: the server works out every number on this page (getDashboardSummary).
  const { data, error, isLoading: loading, isValidating, mutate } = useRpc('getDashboardSummary', []);
  const loadError = error ? friendlyError(error, 'We couldn’t load the dashboard.') : null;
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const refresh = () => {
    void mutate();
  };

  const handleUpdateStatus = async (bookingId: string, newStatus: 'confirmed' | 'pending' | 'cancelled') => {
    setActionLoading(bookingId);
    setActionError(null);
    try {
      await updateBookingStatus(bookingId, newStatus);
      await mutate();
    } catch (e) {
      console.error(e);
      // Keep the server's reason when it gave one (e.g. not enough seats left).
      setActionError(
        ruleOrFriendlyError(e, newStatus === 'cancelled' ? 'We couldn’t cancel that booking. Try again.' : 'We couldn’t confirm that booking. Try again.')
      );
    } finally {
      setActionLoading(null);
    }
  };

  const summary = data ?? EMPTY;
  const { revenue, bookings: counts, trips, users, attention: waiting, upcomingDepartures, recentBookings, announcements } = summary;
  const now = new Date();

  // Booking status split. Ordered by lifecycle; hues also differ in lightness so they
  // stay apart for colour-blind admins, and every colour is paired with a label.
  const statusSplit = [
    { key: 'completed', label: 'Completed', color: 'bg-forest', count: counts.completed },
    { key: 'confirmed', label: 'Confirmed', color: 'bg-emerald-400', count: counts.confirmed },
    { key: 'pending', label: 'Pending', color: 'bg-amber-300', count: counts.pending },
    { key: 'cancelled', label: 'Cancelled', color: 'bg-gray-300', count: counts.cancelled },
  ];
  const statusPill: Record<Booking['status'], string> = {
    confirmed: 'bg-emerald-100 text-emerald-800',
    pending: 'bg-amber-100 text-amber-800',
    completed: 'bg-moss text-forest',
    cancelled: 'bg-rose-100 text-rose-800',
  };

  // ── Needs attention (tier 1): things an admin should act on today ──
  const oldestSlipHours = waiting.oldestSlipAt
    ? Math.round((now.getTime() - Date.parse(waiting.oldestSlipAt)) / 3600000)
    : 0;
  const attention = [
    {
      key: 'slips',
      icon: Wallet,
      count: waiting.slipsToReview,
      label: waiting.slipsToReview === 1 ? 'Payment slip to verify' : 'Payment slips to verify',
      detail: waiting.slipsToReview
        ? `Oldest waiting ${oldestSlipHours < 24 ? `${oldestSlipHours}h` : `${Math.round(oldestSlipHours / 24)}d`}`
        : '',
      href: '/admin/bookings?tab=review',
      urgent: oldestSlipHours >= 24,
    },
    {
      key: 'pending',
      icon: AlertTriangle,
      count: counts.pending,
      label: counts.pending === 1 ? 'Booking awaiting payment' : 'Bookings awaiting payment',
      detail: '',
      href: '/admin/bookings?tab=unpaid',
      urgent: false,
    },
    {
      key: 'departures',
      icon: CalendarClock,
      count: waiting.departuresThisWeek,
      label: waiting.departuresThisWeek === 1 ? 'Departure in the next 7 days' : 'Departures in the next 7 days',
      detail: waiting.nextDepartureTitle ? `Next: ${waiting.nextDepartureTitle}` : '',
      href: '/admin/coordinators',
      urgent: false,
    },
    {
      key: 'waivers',
      icon: FileSignature,
      count: waiting.missingWaivers,
      label: waiting.missingWaivers === 1 ? 'Joiner without a signed waiver' : 'Joiners without a signed waiver',
      detail: 'Leaving within 14 days',
      href: '/admin/coordinators',
      urgent: waiting.missingWaiversSoon > 0,
    },
  ].filter((i) => i.count > 0);

  // Seats on the next departures: the track is capacity, the fill is booked seats.
  // A full trip is good news, so it stays forest with a "Full" label; amber only marks
  // a departure leaving within a week that is still under half full.
  const seatColumns: Column[] = upcomingDepartures.map((b, i) => {
    const day = localDay(b.departureDate);
    const prevDay = i > 0 ? localDay(upcomingDepartures[i - 1].departureDate) : null;
    const booked = b.bookedSlots || 0;
    const cap = Math.max(1, b.maxCapacity || 0);
    const left = Math.max(0, cap - booked);
    const leavesIn = daysBetween(summary.today, b.departureDate);
    const underFilled = leavesIn <= 7 && booked / cap < 0.5;
    const longDate = day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return {
      key: b.id,
      // Month only where it changes, so eight dates fit on a phone.
      label: !prevDay || prevDay.getMonth() !== day.getMonth()
        ? day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : String(day.getDate()),
      value: booked,
      track: cap,
      topLabel: left === 0 ? 'Full' : `${booked}/${cap}`,
      warn: underFilled,
      ariaLabel: `${b.adventureTitle}, ${longDate}: ${booked} of ${cap} seats booked${left === 0 ? ', full' : ''}`,
      readout: (
        <>
          <span className="font-medium">{b.adventureTitle}</span>
          <span className="text-muted"> · {longDate} · </span>
          <span className="tabular-nums">{booked} of {cap} seats</span>
          <span className="text-muted tabular-nums">{left === 0 ? ' · Full' : ` · ${left} left`}</span>
          {underFilled && (
            <span className="text-amber-700"> · under half full, leaves {leavesIn === 0 ? 'today' : `in ${leavesIn}d`}</span>
          )}
        </>
      ),
    };
  });

  const card = 'rounded-2xl border border-forest/10 bg-white';
  const shortDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4">
      {/* ── HEADER ── */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:flex-row phone:items-center">
        <div>
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight phone:hidden">Dashboard</h1>
          <p className="text-sm text-muted mt-1 phone:mt-0">
            {now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={isValidating}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-forest/20 bg-white px-4 phone:justify-center phone:px-0 text-xs font-medium text-forest hover:bg-forest/5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin' : ''}`} />
            <span className="phone:sr-only">Refresh</span>
          </button>
          <Link
            href="/admin/adventures"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-medium text-white hover:bg-forest-light transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add<span className="phone:sr-only"> adventure</span></span>
          </Link>
        </div>
      </header>

      {loadError && <LoadError message={loadError} onRetry={refresh} retrying={isValidating} />}

      {/* ══ TIER 1: act now + how the business is doing (largest) ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Needs attention */}
        <div className="lg:col-span-2 rounded-2xl bg-forest text-white p-5 phone:p-4 flex flex-col">
          <h2 className="font-display text-xl font-medium">Needs attention</h2>
          {loading ? (
            <Skeleton tone="dark" className="h-3 w-28 mt-1.5" />
          ) : (
          <p className="text-xs text-white/60 mt-0.5">
            {loadError ? 'Couldn’t check right now' : attention.length ? `${attention.length} ${attention.length === 1 ? 'thing' : 'things'} to handle` : 'Nothing waiting on you'}
          </p>
          )}

          {loading ? (
            <AttentionListSkeleton />
          ) : !loadError && attention.length === 0 ? (
            <div className="flex-1 grid place-items-center py-6 text-center">
              <div>
                <CheckCircle2 className="w-10 h-10 text-moss mx-auto" />
                <p className="mt-3 font-display text-lg">All clear</p>
                <p className="text-xs text-white/60 mt-1">New receipts and bookings show up here</p>
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {attention.map(({ key, icon: Icon, count, label, detail, href, urgent }) => (
                <li key={key}>
                  <Link
                    href={href}
                    className="group flex items-center gap-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] px-4 py-2.5 transition-colors"
                  >
                    <span className="font-display text-2xl font-medium tabular-nums w-10 text-center">{count}</span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${urgent ? 'text-amber-300' : 'text-moss'}`} />
                        {label}
                      </span>
                      {detail && (
                        <span className={`block text-xs truncate mt-0.5 ${urgent ? 'text-amber-200' : 'text-white/60'}`}>{detail}</span>
                      )}
                    </span>
                    <ArrowRight className="w-4 h-4 text-white/40 group-hover:text-white transition-colors shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Revenue so far + seats on the next departures */}
        <div className={`${card} lg:col-span-3 p-5 phone:p-4`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted">Revenue so far this month</p>
              <p className="font-display text-3xl sm:text-4xl font-medium text-forest tabular-nums mt-1">
                {loading ? <ValueSkeleton className="h-9 w-40" /> : peso(revenue.monthToDate)}
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                {!loading && revenue.change !== null && (
                  <span className={`font-medium tabular-nums ${revenue.change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {revenue.change >= 0 ? '+' : ''}{revenue.change}% vs the same {revenue.dayOfMonth} {revenue.dayOfMonth === 1 ? 'day' : 'days'} last month
                  </span>
                )}
                {!loading && <span className="text-muted tabular-nums">{peso(revenue.allTime)} paid all time</span>}
              </p>
              {!loading && revenue.unpriced > 0 && (
                <p className="mt-1 text-xs text-amber-700">
                  {revenue.unpriced} paid {revenue.unpriced === 1 ? 'booking has' : 'bookings have'} no price and {revenue.unpriced === 1 ? 'isn’t' : 'aren’t'} counted
                </p>
              )}
            </div>
            <Link href="/admin/reports" className="inline-flex items-center gap-1 tap text-xs font-medium text-forest hover:text-clay shrink-0">
              Reports <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 border-t border-forest/10 pt-4">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium text-forest">Seats on the next departures</h2>
              <Link href="/admin/adventures" className="tap text-xs font-medium text-forest hover:text-clay">All trips</Link>
            </div>
            {loading ? (
              <div className="h-[156px]">
                <ColumnChartSkeleton height={124} columns={6} label="Loading departures" />
              </div>
            ) : seatColumns.length ? (
              <ColumnChart
                columns={seatColumns}
                label="Seats booked on the next departures"
                height={124}
                defaultKey={seatColumns[0].key}
              />
            ) : (
              <div className="py-6 text-center">
                <div>
                  <p className="text-sm font-medium text-forest">No departures scheduled</p>
                  <Link href="/admin/adventures" className="mt-2 inline-flex text-xs font-medium text-clay hover:underline">
                    Add a schedule
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ TIER 2: key counts, one compact strip ══ */}
      <section>
        <dl className={`${card} grid grid-cols-2 lg:grid-cols-4 divide-forest/10 [&>div]:border-forest/10 [&>div:nth-child(odd)]:border-r lg:[&>div]:border-r lg:[&>div:last-child]:border-r-0 [&>div:nth-child(-n+2)]:border-b lg:[&>div:nth-child(-n+2)]:border-b-0`}>
          {[
            { label: 'Bookings', value: counts.total, sub: `${counts.pending} pending` },
            { label: 'Paid bookings', value: counts.paid, sub: `${counts.confirmed} confirmed · ${counts.completed} done` },
            { label: 'Adventures', value: trips.total, sub: `${trips.active} active` },
            { label: 'Users', value: users.total, sub: `${users.explorers} explorers · ${users.coordinators} guides` },
          ].map((k) => (
            <div key={k.label} className="px-4 py-3">
              <dt className="text-xs text-muted">{k.label}</dt>
              <dd className="font-display text-2xl font-medium text-forest tabular-nums mt-0.5">{loading ? <ValueSkeleton className="h-7 w-14" /> : k.value.toLocaleString()}</dd>
              <dd className="text-xs text-muted truncate">{loading ? <ValueSkeleton className="h-3 w-24" /> : k.sub}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ══ TIER 3: day-to-day work ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent bookings */}
        <div className={`${card} lg:col-span-2 overflow-hidden`}>
          <div className="flex items-center justify-between px-5 py-3 border-b border-forest/10">
            <h2 className="font-display text-lg font-medium text-forest">Recent bookings</h2>
            <Link href="/admin/bookings" className="tap text-xs font-medium text-forest hover:text-clay">View all</Link>
          </div>
          {actionError && (
            <p role="alert" className="mx-5 mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {actionError}
            </p>
          )}

          {loading ? (
            <TableSkeleton label="Loading bookings" columns={['w-40', 'w-16', 'w-6', 'w-16', 'w-20']} headClassName="" />
          ) : recentBookings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="stack-table w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-muted">
                    <th className="py-2 pl-5 sm:pl-6 pr-3 font-medium">Expedition</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium text-right">Pax</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 pr-5 sm:pr-6 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest/10 border-t border-forest/10">
                  {recentBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-sand/40 transition-colors">
                      <td className="py-2 pl-5 sm:pl-6 pr-3">
                        <div className="font-medium text-sm text-forest truncate max-w-[220px]">{b.adventureTitle}</div>
                        <div className="text-muted truncate max-w-[220px]">{b.participantNames?.join(', ') || 'Anonymous joiner'}</div>
                      </td>
                      <td data-label="Date" className="py-2 pr-3 text-muted whitespace-nowrap">{shortDate(b.date)}</td>
                      <td data-label="Pax" className="py-2 pr-3 text-right tabular-nums font-medium text-forest">{b.participantCount || 1}</td>
                      <td data-label="Status" className="py-2 pr-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full font-medium capitalize ${statusPill[b.status] || statusPill.pending}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="py-2 pr-5 sm:pr-6">
                        <div className="flex justify-end gap-1.5 phone:mt-3 phone:gap-2 phone:empty:hidden">
                          {b.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateStatus(b.id, 'confirmed')}
                              disabled={actionLoading === b.id}
                              className="h-7 px-2.5 phone:flex-1 phone:px-5 rounded-full bg-forest text-white font-medium hover:bg-forest-light transition-colors disabled:opacity-50"
                            >
                              Confirm
                            </button>
                          )}
                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <button
                              onClick={() => handleUpdateStatus(b.id, 'cancelled')}
                              disabled={actionLoading === b.id}
                              className="h-7 px-2.5 phone:flex-1 phone:border phone:border-rose-200 phone:px-5 rounded-full text-rose-700 font-medium hover:bg-rose-50 transition-colors disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-forest">No bookings yet</p>
              <Link href="/admin/adventures" className="mt-3 inline-flex text-xs font-medium text-clay hover:underline">Publish an adventure</Link>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Booking status */}
          <div className={`${card} p-5`}>
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-base font-medium text-forest">Booking status</h2>
              <span className="text-xs text-muted tabular-nums">{counts.total} total</span>
            </div>
            {/* The list below carries the same numbers, so the bar itself is decorative for screen readers */}
            <div className="mt-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-forest/5" aria-hidden>
              {counts.total > 0 &&
                statusSplit.filter((x) => x.count > 0).map((x) => (
                  <div key={x.key} className={x.color} style={{ width: `${(x.count / counts.total) * 100}%` }} />
                ))}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {statusSplit.map((x) => (
                <li key={x.key} className="flex items-center gap-2 text-xs">
                  <span className={`w-3 h-3 rounded-[3px] ${x.color}`} />
                  <span className="text-forest">{x.label}</span>
                  <span className="ml-auto font-medium text-forest tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ══ TIER 4: reference (smallest) ══ */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 phone:grid-cols-1">
        {/* Adventures */}
        <div className={`${card} p-5`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-forest">Adventures</h2>
            <Link href="/admin/adventures" className="tap text-xs font-medium text-forest hover:text-clay">View all</Link>
          </div>
          {loading ? <MiniTripListSkeleton /> : (
          <ul className="space-y-2.5">
            {trips.preview.map((adv) => (
              <li key={adv.id}>
                <Link href={`/admin/adventures/${adv.id}`} className="group flex items-center gap-3 phone:min-h-[44px]">
                  <img src={adv.imageUrl} alt="" width={40} height={40} loading="lazy" decoding="async" className="w-10 h-10 rounded-lg object-cover shrink-0 bg-forest/10" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-forest truncate group-hover:text-clay">{adv.title}</p>
                    <p className="flex items-center gap-1 text-2xs text-muted truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {adv.location}
                    </p>
                  </div>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${adv.active ? 'bg-emerald-600' : 'bg-gray-400'}`} title={adv.active ? 'Active' : 'Draft'} />
                </Link>
              </li>
            ))}
          </ul>
          )}
        </div>

        {/* Shortcuts */}
        <nav className={`${card} p-5`} aria-label="Shortcuts">
          <h2 className="text-sm font-medium text-forest mb-2">Shortcuts</h2>
          {[
            { href: '/admin/adventures', icon: Mountain, label: 'Adventures & schedules' },
            { href: '/admin/bookings?tab=review', icon: CreditCard, label: 'Verify payments' },
            { href: '/admin/users', icon: Users, label: 'Users & coordinators' },
            { href: '/admin/announcements', icon: Megaphone, label: 'Trail advisories' },
          ].map(({ href, icon: Icon, label }) => (
            <Link key={label} href={href} className="group -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 phone:[&>span]:text-sm hover:bg-sand/60 transition-colors">
              <Icon className="w-4 h-4 text-forest/60" />
              <span className="text-xs font-medium text-forest">{label}</span>
              <ArrowRight className="ml-auto w-3.5 h-3.5 text-forest/30 group-hover:text-forest transition-colors" />
            </Link>
          ))}
        </nav>

        {/* Announcements */}
        <div className={`${card} p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-forest">Announcements</h2>
            <Link href="/admin/announcements" className="tap text-xs font-medium text-forest hover:text-clay">Manage</Link>
          </div>
          {loading ? (
            <MiniTextListSkeleton />
          ) : announcements.length > 0 ? (
            <ul className="mt-2 divide-y divide-forest/10">
              {announcements.map((a) => (
                <li key={a.id} className="py-2">
                  <p className="text-xs font-medium text-forest line-clamp-1">{a.title}</p>
                  <p className="text-2xs text-muted line-clamp-1 mt-0.5">{a.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted mt-2">No active announcements</p>
          )}
        </div>
      </section>
    </main>
  );
}
