// /admin/bookings: one page of bookings at a time (ADR-034), with the tab counts and the verified
// revenue, and the booking dialog. Before, the page loaded every booking, receipt and user.
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/backend/db/prisma';
import type { Booking, BookingDetail, BookingList, BookingListRow, BookingTab } from '@/shared/types';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';
import { out } from './shared';
import { getPaymentReceiptsByBookingId } from './payments';

export const BOOKING_TABS: BookingTab[] = ['review', 'unpaid', 'confirmed', 'cancelled', 'all'];

// Which bookings each tab holds. The counts and the rows use these same conditions.
const TAB_SQL: Record<BookingTab, Prisma.Sql> = {
  review: Prisma.sql`b."paymentStatus" = 'payment_submitted'`,
  unpaid: Prisma.sql`b."status" NOT IN ('cancelled', 'confirmed') AND b."paymentStatus" IS DISTINCT FROM 'payment_submitted'`,
  confirmed: Prisma.sql`b."status" IN ('confirmed', 'completed')`,
  cancelled: Prisma.sql`b."status" = 'cancelled'`,
  all: Prisma.sql`TRUE`,
};

/** Text search over the booking id, trip, joiner names, account name, email and phone, and receipt references. */
function searchSql(q: string): Prisma.Sql {
  const text = q.trim();
  if (!text) return Prisma.empty;
  // % and _ are LIKE wildcards: match them as plain characters.
  const like = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  return Prisma.sql`AND (
    b."id" ILIKE ${like}
    OR b."adventureTitle" ILIKE ${like}
    OR array_to_string(b."participantNames", ' ') ILIKE ${like}
    OR u."name" ILIKE ${like}
    OR u."email" ILIKE ${like}
    OR u."phone" ILIKE ${like}
    OR EXISTS (SELECT 1 FROM "PaymentReceipt" r WHERE r."bookingId" = b."id" AND r."referenceNumber" ILIKE ${like})
  )`;
}

async function tabCounts(): Promise<Record<BookingTab, number>> {
  const [c] = await prisma.$queryRaw<Record<BookingTab, bigint>[]>`
    SELECT
      count(*) FILTER (WHERE ${TAB_SQL.review}) AS "review",
      count(*) FILTER (WHERE ${TAB_SQL.unpaid}) AS "unpaid",
      count(*) FILTER (WHERE ${TAB_SQL.confirmed}) AS "confirmed",
      count(*) FILTER (WHERE ${TAB_SQL.cancelled}) AS "cancelled",
      count(*) AS "all"
    FROM "Booking" b`;
  return Object.fromEntries(BOOKING_TABS.map((t) => [t, Number(c?.[t] ?? 0)])) as Record<BookingTab, number>;
}

/**
 * One page of a tab, searched. 'auto' shows "review" while receipts wait for review, else "all".
 * Receipts to review are oldest first (by their latest receipt); every other tab is newest booking first.
 */
export async function listBookings({ tab, q = '', page = 1 }: { tab: BookingTab | 'auto'; q?: string; page?: number }): Promise<BookingList> {
  const countsReady = tabCounts();
  const revenueReady = prisma.paymentReceipt.aggregate({ where: { status: 'verified' }, _sum: { amount: true } });
  // Only 'auto' has to wait for the counts before it knows which rows to read.
  const shown: BookingTab = tab === 'auto' ? ((await countsReady).review > 0 ? 'review' : 'all') : tab;

  const where = Prisma.sql`FROM "Booking" b LEFT JOIN "User" u ON u."id" = b."userId" WHERE ${TAB_SQL[shown]} ${searchSql(q)}`;
  const order =
    shown === 'review'
      ? Prisma.sql`(SELECT max(r."submittedAt") FROM "PaymentReceipt" r WHERE r."bookingId" = b."id") ASC NULLS FIRST, b."createdAt" DESC`
      : Prisma.sql`b."createdAt" DESC`;
  const [counts, matched, pageIds, revenue] = await Promise.all([
    countsReady,
    q.trim() ? prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS "n" ${where}` : null,
    prisma.$queryRaw<{ id: string }[]>`SELECT b."id" ${where} ORDER BY ${order} LIMIT ${ROWS_PER_PAGE} OFFSET ${(page - 1) * ROWS_PER_PAGE}`,
    revenueReady,
  ]);
  const ids = pageIds.map((r) => r.id);

  const [rows, paid] = ids.length
    ? await Promise.all([
        prisma.booking.findMany({
          where: { id: { in: ids } },
          select: {
            id: true, userId: true, adventureTitle: true, participantNames: true, participantCount: true, price: true,
            date: true, status: true, paymentStatus: true, createdAt: true,
            user: { select: { name: true, email: true } },
          },
        }),
        prisma.paymentReceipt.groupBy({ by: ['bookingId'], where: { bookingId: { in: ids }, status: 'verified' }, _sum: { amount: true } }),
      ])
    : [[], []];
  const paidBy = new Map(paid.map((p) => [p.bookingId, p._sum.amount ?? 0]));
  const byId = new Map(
    rows.map(({ user, participantNames, ...b }): [string, BookingListRow] => [
      b.id,
      out<BookingListRow>({
        ...b,
        leadName: participantNames[0],
        joinerName: user?.name,
        joinerEmail: user?.email,
        paid: paidBy.get(b.id) ?? 0,
      }),
    ])
  );

  return {
    tab: shown,
    rows: ids.map((id) => byId.get(id)).filter((r): r is BookingListRow => !!r),
    total: matched ? Number(matched[0]?.n ?? 0) : counts[shown],
    page,
    pageSize: ROWS_PER_PAGE,
    counts,
    revenue: revenue._sum.amount ?? 0,
  };
}

/** Everything the booking dialog shows. The receipts carry no image; receiptUrl opens it. */
export async function getBookingDetail(id: string): Promise<BookingDetail | null> {
  const [row, receipts, config] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: { user: { select: { name: true, email: true, phone: true, emergencyContact: true, createdAt: true } } },
    }),
    getPaymentReceiptsByBookingId(id),
    prisma.systemConfig.findUnique({ where: { id: 'default' }, select: { depositPercentage: true } }),
  ]);
  if (!row) return null;
  const { user, idempotencyKey: _key, ...booking } = row;
  return {
    booking: out<Booking>(booking),
    joiner: user ? out<BookingDetail['joiner'] & object>(user) : null,
    receipts,
    paid: receipts.filter((r) => r.status === 'verified').reduce((s, r) => s + r.amount, 0),
    depositPercentage: config?.depositPercentage || 50,
  };
}
