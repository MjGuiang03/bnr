// Admin dashboard and reports. The numbers are worked out here, so each page gets one small answer
// instead of every booking, user, receipt and departure. The revenue rules are the helpers in
// src/shared/lib/revenue.ts, shared by both pages, and days are Philippine calendar days.
import { prisma } from '@/backend/db/prisma';
import type { Booking, DashboardSummary, ReportRange, ReportsSummary } from '@/shared/types';
import { isPaid, bookingTotal, joinersOf, madeAt, sumRevenue, monthlyRevenue, monthToDate } from '@/shared/lib/revenue';
import { todayPH, addDays, phParts, phDayStart } from '@/shared/lib/tripDate';

const DAY = 86400_000;
const PAID = ['confirmed', 'completed'];
/** Departures still to run: not cancelled, not finished, on a trip that was not deleted (ADR-024). */
const LIVE_DEPARTURE = { status: { notIn: ['cancelled', 'completed'] }, adventure: { deletedAt: null } };

export async function getDashboardSummary(now = new Date()): Promise<DashboardSummary> {
  const today = todayPH(now);
  const { year, month } = phParts(now);
  const waiverRule = { status: 'confirmed', waiverSigned: false };

  const [
    byStatus, paidSum, unpriced, lastTwoMonths, tripCount, activeTrips, byRole, slips,
    upcoming, thisWeek, missingWaivers, missingWaiversSoon, recent, preview, announcements,
  ] = await Promise.all([
    prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.booking.aggregate({ where: { status: { in: PAID }, price: { gt: 0 } }, _sum: { price: true } }),
    prisma.booking.count({ where: { status: { in: PAID }, OR: [{ price: null }, { price: { lte: 0 } }] } }),
    // Month to date needs only the paid bookings made since the 1st of last month.
    prisma.booking.findMany({
      where: { status: { in: PAID }, createdAt: { gte: phDayStart(year, month - 1, 1) } },
      select: { status: true, price: true, createdAt: true, date: true },
    }),
    prisma.adventure.count({ where: { deletedAt: null } }),
    prisma.adventure.count({ where: { deletedAt: null, active: true } }),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.paymentReceipt.aggregate({ where: { status: 'submitted' }, _count: { _all: true }, _min: { submittedAt: true } }),
    // Dates are YYYY-MM-DD text (older rows a full ISO time), so they compare as strings.
    prisma.departureBatch.findMany({
      where: { ...LIVE_DEPARTURE, departureDate: { gte: today } },
      orderBy: { departureDate: 'asc' },
      take: 8,
      select: { id: true, adventureTitle: true, departureDate: true, bookedSlots: true, maxCapacity: true },
    }),
    prisma.departureBatch.count({ where: { ...LIVE_DEPARTURE, departureDate: { gte: today, lt: addDays(today, 8) } } }),
    prisma.booking.count({ where: { ...waiverRule, date: { gte: today, lt: addDays(today, 15) } } }),
    prisma.booking.count({ where: { ...waiverRule, date: { gte: today, lt: addDays(today, 4) } } }),
    prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: { id: true, adventureTitle: true, participantNames: true, participantCount: true, date: true, status: true },
    }),
    prisma.adventure.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      take: 4,
      select: { id: true, title: true, location: true, imageUrl: true, active: true },
    }),
    prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 3, select: { id: true, title: true, content: true } }),
  ]);

  const status = (s: string) => byStatus.find((g) => g.status === s)?._count._all ?? 0;
  const role = (r: string) => byRole.find((g) => g.role === r)?._count._all ?? 0;
  const mtd = monthToDate(lastTwoMonths.map(revenueRow), now);

  return {
    today,
    revenue: {
      monthToDate: mtd.current,
      change: mtd.change,
      dayOfMonth: mtd.dayOfMonth,
      allTime: paidSum._sum.price ?? 0,
      unpriced,
    },
    bookings: {
      total: byStatus.reduce((s, g) => s + g._count._all, 0),
      paid: status('confirmed') + status('completed'),
      completed: status('completed'),
      confirmed: status('confirmed'),
      pending: status('pending'),
      cancelled: status('cancelled'),
    },
    trips: { total: tripCount, active: activeTrips, preview },
    users: {
      total: byRole.reduce((s, g) => s + g._count._all, 0),
      explorers: role('USER'),
      coordinators: role('COORDINATOR'),
    },
    attention: {
      slipsToReview: slips._count._all,
      oldestSlipAt: slips._min.submittedAt?.toISOString() ?? null,
      departuresThisWeek: thisWeek,
      // The first upcoming departure is the first of this week whenever this week has any.
      nextDepartureTitle: thisWeek ? (upcoming[0]?.adventureTitle ?? null) : null,
      missingWaivers,
      missingWaiversSoon,
    },
    upcomingDepartures: upcoming,
    recentBookings: recent.map((b) => ({ ...b, status: b.status as Booking['status'] })),
    announcements,
  };
}

const RANGE_DAYS: Record<ReportRange, number | null> = { '30d': 30, '90d': 90, year: 365, all: null };

type BookingFact = Pick<Booking, 'id' | 'adventureId' | 'adventureTitle' | 'participantCount' | 'price' | 'status' | 'createdAt' | 'date'>;

const revenueRow = (r: { status: string; price: number | null; createdAt: Date; date: string }) => ({
  status: r.status as Booking['status'],
  price: r.price ?? undefined,
  createdAt: r.createdAt.toISOString(),
  date: r.date,
});

/** The booking fields reports need, newest first; only bookings made since `since` when given. */
async function bookingFacts(since?: Date): Promise<BookingFact[]> {
  const rows = await prisma.booking.findMany({
    where: since ? { createdAt: { gte: since } } : undefined,
    orderBy: { createdAt: 'desc' },
    select: { id: true, adventureId: true, adventureTitle: true, participantCount: true, price: true, status: true, createdAt: true, date: true },
  });
  return rows.map((r) => ({ ...r, ...revenueRow(r) }));
}

export async function getReportsSummary(range: ReportRange, now = new Date()): Promise<ReportsSummary> {
  const days = RANGE_DAYS[range];
  const monthCount = range === 'year' || range === 'all' ? 12 : 6;
  const t = now.getTime();
  const { year, month } = phParts(now);
  // A period, the period before it (for the change) and the months of the chart: nothing older is read.
  const since = days === null ? undefined : new Date(Math.min(t - 2 * days * DAY, phDayStart(year, month - (monthCount - 1), 1).getTime()));

  const [bookings, trips, departures, coordinators] = await Promise.all([
    bookingFacts(since),
    prisma.adventure.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, title: true, category: true, price: true },
    }),
    prisma.departureBatch.findMany({
      where: { adventure: { deletedAt: null }, status: { not: 'cancelled' } },
      select: { adventureId: true, coordinatorId: true, status: true, maxCapacity: true, bookedSlots: true, departureDate: true },
    }),
    prisma.user.findMany({ where: { role: 'COORDINATOR' }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } }),
  ]);

  const age = (b: BookingFact) => t - madeAt(b).getTime();
  const inRange = days === null ? bookings : bookings.filter((b) => age(b) <= days * DAY);
  const inPrevRange = days === null ? [] : bookings.filter((b) => age(b) > days * DAY && age(b) <= 2 * days * DAY);
  const paid = inRange.filter(isPaid);
  const { total: revenue, unpriced } = sumRevenue(paid);
  const pricedCount = paid.length - unpriced;
  const prevRevenue = sumRevenue(inPrevRange.filter(isPaid)).total;

  // Older bookings may point at a trip by title only.
  const tripOf = (b: BookingFact) => trips.find((a) => a.id === b.adventureId || a.title === b.adventureTitle);

  const routes = trips
    .map((trip) => {
      const list = paid.filter((b) => b.adventureId === trip.id || b.adventureTitle === trip.title);
      const own = departures.filter((d) => d.adventureId === trip.id);
      const capacity = own.reduce((s, d) => s + (d.maxCapacity || 0), 0);
      const filled = own.reduce((s, d) => s + (d.bookedSlots || 0), 0);
      return {
        ...trip,
        bookings: list.length,
        pax: list.reduce((s, b) => s + joinersOf(b), 0),
        revenue: sumRevenue(list).total,
        occupancy: capacity > 0 ? Math.min(100, Math.round((filled / capacity) * 100)) : null,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const byCategory = new Map<string, number>();
  for (const b of paid) {
    const category = tripOf(b)?.category || 'Other';
    byCategory.set(category, (byCategory.get(category) || 0) + (bookingTotal(b) ?? 0));
  }

  return {
    range,
    revenue,
    unpriced,
    change: days !== null && prevRevenue > 0 ? Math.round(((revenue - prevRevenue) / prevRevenue) * 100) : null,
    paidCount: paid.length,
    madeCount: inRange.length,
    joiners: paid.reduce((s, b) => s + joinersOf(b), 0),
    avgValue: pricedCount ? revenue / pricedCount : 0,
    paidRate: inRange.length ? Math.round((paid.length / inRange.length) * 100) : null,
    months: monthlyRevenue(bookings, monthCount, now),
    routes,
    categories: [...byCategory].sort((a, b) => b[1] - a[1]),
    coordinators: coordinators
      .map((u) => {
        const mine = departures.filter((d) => d.coordinatorId === u.id);
        const led = mine.filter((d) => d.status === 'completed' || new Date(d.departureDate).getTime() < t);
        return {
          ...u,
          led: led.length,
          upcoming: mine.length - led.length,
          guided: led.reduce((s, d) => s + (d.bookedSlots || 0), 0),
        };
      })
      .sort((a, b) => b.led - a.led || b.upcoming - a.upcoming),
  };
}

/** A CSV text field. A leading = + - @ gets a ' so spreadsheet apps do not run it as a formula. */
const csvText = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

/** Every booking made in the period (any status), newest first, as CSV for the Export button. */
export async function exportBookingsCsv(range: ReportRange, now = new Date()): Promise<string> {
  const days = RANGE_DAYS[range];
  const t = now.getTime();
  const bookings = await bookingFacts(days === null ? undefined : new Date(t - days * DAY));
  const rows = (days === null ? bookings : bookings.filter((b) => t - madeAt(b).getTime() <= days * DAY)).map((b) => [
    b.id,
    csvText(b.adventureTitle),
    (b.createdAt || '').slice(0, 10),
    b.date,
    joinersOf(b),
    b.status,
    bookingTotal(b) ?? '',
  ]);
  const headers = ['Booking ID', 'Adventure', 'Booked on', 'Trip date', 'Pax', 'Status', 'Total (PHP)'];
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
