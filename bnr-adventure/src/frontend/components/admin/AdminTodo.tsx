'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getAllPaymentReceipts, getAllBookings, getAllDepartureBatches } from '@/frontend/data/client';
import { ADMIN_TODO_ENABLED } from '@/shared/config/features';

interface Item {
  key: string;
  count: number;
  label: string;
  detail: string;
  href: string;
  urgent?: boolean;
}

const DAY = 86400000;
const daysUntil = (date: string) => Math.ceil((new Date(date + 'T00:00:00').getTime() - Date.now()) / DAY);

// "Needs attention" list for the admin dashboard. Hidden while NEXT_PUBLIC_ENABLE_ADMIN_TODO is off.
export default function AdminTodo() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!ADMIN_TODO_ENABLED) return;
    Promise.all([getAllPaymentReceipts(), getAllBookings(), getAllDepartureBatches()])
      .then(([receipts, bookings, batches]) => {
        const pending = receipts.filter((r) => r.status === 'submitted');
        const oldestHours = pending.length
          ? Math.round((Date.now() - Math.min(...pending.map((r) => new Date(r.submittedAt).getTime()))) / 3600000)
          : 0;

        const soon = batches.filter((b) => {
          const d = daysUntil(b.departureDate);
          return d >= 0 && d <= 7 && b.status !== 'cancelled' && b.status !== 'completed';
        });

        const upcoming = bookings.filter((b) => {
          const d = daysUntil(b.date);
          return b.status === 'confirmed' && d >= 0 && d <= 14;
        });
        const noWaiver = upcoming.filter((b) => !b.waiverSigned);

        const staleUnpaid = bookings.filter(
          (b) =>
            b.status !== 'cancelled' &&
            (!b.paymentStatus || b.paymentStatus === 'unpaid' || b.paymentStatus === 'rejected') &&
            Date.now() - new Date(b.createdAt).getTime() > 2 * DAY
        );

        setItems(
          [
            {
              key: 'receipts',
              count: pending.length,
              label: pending.length === 1 ? 'Payment receipt to review' : 'Payment receipts to review',
              detail: pending.length ? `Oldest waiting ${oldestHours < 24 ? `${oldestHours} h` : `${Math.round(oldestHours / 24)} d`}` : '',
              href: '/admin/bookings?tab=review',
              urgent: oldestHours >= 24,
            },
            {
              key: 'departures',
              count: soon.length,
              label: soon.length === 1 ? 'Departure in the next 7 days' : 'Departures in the next 7 days',
              detail: soon
                .slice(0, 2)
                .map((b) => `${b.adventureTitle} · ${b.departureDate} · ${b.bookedSlots}/${b.maxCapacity}`)
                .join('  ·  '),
              href: '/admin/coordinators',
            },
            {
              key: 'waivers',
              count: noWaiver.length,
              label: noWaiver.length === 1 ? 'Joiner without a signed waiver' : 'Joiners without a signed waiver',
              detail: 'Confirmed bookings leaving within 14 days',
              href: '/admin/coordinators',
              urgent: noWaiver.some((b) => daysUntil(b.date) <= 3),
            },
            {
              key: 'unpaid',
              count: staleUnpaid.length,
              label: staleUnpaid.length === 1 ? 'Booking unpaid for over 2 days' : 'Bookings unpaid for over 2 days',
              detail: 'Follow up, or cancel to free the seats',
              href: '/admin/bookings?tab=unpaid',
            },
          ].filter((i) => i.count > 0)
        );
      })
      .catch(() => setFailed(true));
  }, []);

  if (!ADMIN_TODO_ENABLED) return null;

  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
      <h2 className="font-display text-lg font-medium text-forest">Needs attention</h2>
      {failed && <p className="mt-3 text-sm text-rose-700">We couldn’t load this list. Refresh to try again.</p>}
      {!failed && items === null && <p className="mt-3 text-sm text-muted">Checking…</p>}
      {items && items.length === 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" strokeWidth={1.5} />
          Nothing waiting on you
        </p>
      )}
      {items && items.length > 0 && (
        <ul className="mt-4 divide-y divide-forest/10">
          {items.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="group flex items-center gap-4 py-3 transition-colors hover:bg-sand/40">
                <span
                  className={`w-10 shrink-0 text-right font-display text-2xl font-medium tabular-nums ${
                    i.urgent ? 'text-clay-deep' : 'text-forest'
                  }`}
                >
                  {i.count}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-forest">{i.label}</span>
                  {i.detail && <span className="block truncate text-sm text-muted">{i.detail}</span>}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted group-hover:text-forest transition-colors" strokeWidth={1.5} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
