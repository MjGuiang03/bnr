'use client';

import { toast } from 'sonner';
import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import FieldError from '@/frontend/components/ui/FieldError';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  ExternalLink,
  Mail,
  Phone,
  ShieldAlert,
  Users,
  ChevronRight,
  Smartphone,
  Building2,
} from 'lucide-react';
import {
  getAllBookings,
  getAllPaymentReceipts,
  getAllUsers,
  getSystemConfig,
  updateBookingStatus,
  updatePaymentReceiptStatus,
} from '@/frontend/data/client';
import type { Booking, PaymentReceipt, User } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import Dialog from '@/frontend/components/ui/Dialog';
import { useConfirm } from '@/frontend/components/ui/useConfirm';

type Tab = 'review' | 'unpaid' | 'confirmed' | 'cancelled' | 'all';

const peso = (n: number) => `₱${Math.round(n).toLocaleString()}`;
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const departure = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? shortDate(d + 'T00:00:00') : d);

const PAYMENT_LABEL: Record<string, { label: string; cls: string }> = {
  unpaid: { label: 'Unpaid', cls: 'bg-sand text-muted border-forest/15' },
  payment_submitted: { label: 'Receipt to review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  verified: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Receipt rejected', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
};
const BOOKING_LABEL: Record<string, string> = {
  pending: 'Awaiting payment',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const RECEIPT_LABEL: Record<string, { label: string; cls: string }> = {
  submitted: { label: 'To review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  verified: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
};

const Badge = ({ cls, children }: { cls: string; children: React.ReactNode }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>
    {children}
  </span>
);

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [depositPct, setDepositPct] = useState(50);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [viewingSlip, setViewingSlip] = useState<PaymentReceipt | null>(null);
  const [rejecting, setRejecting] = useState<PaymentReceipt | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const { confirm, confirmDialog } = useConfirm();

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [b, r, u, cfg] = await Promise.all([
        getAllBookings(),
        getAllPaymentReceipts(),
        getAllUsers().catch(() => [] as User[]),
        getSystemConfig().catch(() => null),
      ]);
      setBookings(b);
      setReceipts(r);
      setUsers(u);
      if (cfg?.depositPercentage) setDepositPct(cfg.depositPercentage);
      return { b, r };
    } catch (e) {
      console.error(e);
      setLoadError(friendlyError(e, 'We couldn’t load bookings. Refresh to try again.'));
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ?tab=review and ?booking=<id> let other admin pages link straight in.
    const params = new URLSearchParams(window.location.search);
    load().then((data) => {
      const wanted = params.get('tab') as Tab | null;
      if (wanted && ['review', 'unpaid', 'confirmed', 'cancelled', 'all'].includes(wanted)) setTab(wanted);
      else if (data?.r.some((x) => x.status === 'submitted')) setTab('review');
      const id = params.get('booking');
      if (id) setOpenId(id);
    });
  }, []);

  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const receiptsByBooking = useMemo(() => {
    const m = new Map<string, PaymentReceipt[]>();
    for (const r of receipts) m.set(r.bookingId, [...(m.get(r.bookingId) || []), r]);
    m.forEach((list) => list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));
    return m;
  }, [receipts]);

  const paidFor = (bookingId: string) =>
    (receiptsByBooking.get(bookingId) || []).filter((r) => r.status === 'verified').reduce((s, r) => s + r.amount, 0);

  const inTab = (b: Booking, t: Tab) => {
    if (t === 'all') return true;
    if (t === 'review') return b.paymentStatus === 'payment_submitted';
    if (t === 'unpaid') return b.status !== 'cancelled' && b.status !== 'confirmed' && b.paymentStatus !== 'payment_submitted';
    if (t === 'confirmed') return b.status === 'confirmed' || b.status === 'completed';
    return b.status === 'cancelled';
  };

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { review: 0, unpaid: 0, confirmed: 0, cancelled: 0, all: bookings.length };
    for (const b of bookings) (['review', 'unpaid', 'confirmed', 'cancelled'] as Tab[]).forEach((t) => inTab(b, t) && c[t]++);
    return c;
  }, [bookings]);

  const revenue = receipts.filter((r) => r.status === 'verified').reduce((s, r) => s + r.amount, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => inTab(b, tab))
      .filter((b) => {
        if (!q) return true;
        const u = userById.get(b.userId);
        const refs = (receiptsByBooking.get(b.id) || []).map((r) => r.referenceNumber).join(' ');
        return [b.id, b.adventureTitle, b.participantNames.join(' '), u?.name, u?.email, u?.phone, refs]
          .filter(Boolean)
          .some((s) => String(s).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        // Oldest receipt first when reviewing; newest booking first elsewhere.
        if (tab === 'review') {
          const ra = receiptsByBooking.get(a.id)?.[0]?.submittedAt || '';
          const rb = receiptsByBooking.get(b.id)?.[0]?.submittedAt || '';
          return ra.localeCompare(rb);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [bookings, tab, search, userById, receiptsByBooking]);

  const open = bookings.find((b) => b.id === openId) || null;
  const openUser = open ? userById.get(open.userId) : undefined;
  const openReceipts = open ? receiptsByBooking.get(open.id) || [] : [];

  // --- Actions ---

  const approve = async (r: PaymentReceipt) => {
    setBusy(r.id);
    setActionError(null);
    try {
      await updatePaymentReceiptStatus(r.id, 'verified');
      await load();
      toast.success('Payment verified', {
        description: `${peso(r.amount)} from ${userById.get(r.userId)?.name || 'the joiner'} · ${r.adventureTitle}. They’ve been notified.`,
      });
    } catch (e: any) {
      // Keep the server's reason (e.g. not enough seats to reactivate a cancelled booking).
      setActionError(ruleOrFriendlyError(e, 'We couldn’t approve that payment. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const [rejectTried, setRejectTried] = useState(false);
  const reject = async () => {
    if (!rejecting) return;
    if (!rejectionReason.trim()) {
      setRejectTried(true);
      document.getElementById('reject-reason')?.focus();
      return;
    }
    setBusy(rejecting.id);
    setActionError(null);
    try {
      const rejected = rejecting;
      await updatePaymentReceiptStatus(rejected.id, 'rejected', rejectionReason.trim());
      setRejecting(null);
      setRejectionReason('');
      await load();
      toast('Payment rejected', {
        description: `${peso(rejected.amount)} from ${userById.get(rejected.userId)?.name || 'the joiner'}. They’ve been asked to upload a new receipt.`,
      });
    } catch (e: any) {
      setActionError(friendlyError(e, 'We couldn’t reject that payment. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const cancelBooking = async (b: Booking) => {
    const paid = paidFor(b.id);
    const ok = await confirm({
      title: 'Cancel this booking?',
      message: `${b.adventureTitle} for ${b.participantCount} joiner${b.participantCount === 1 ? '' : 's'}. Their seats go back on sale.${
        paid ? ` They already paid ${peso(paid)}; arrange the refund or transfer separately.` : ''
      }`,
      confirmLabel: 'Cancel booking',
      danger: true,
    });
    if (!ok) return;
    setBusy(b.id);
    setActionError(null);
    try {
      await updateBookingStatus(b.id, 'cancelled');
      await load();
    } catch (e: any) {
      setActionError(friendlyError(e, 'We couldn’t cancel that booking. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'review', label: 'To review' },
    { id: 'unpaid', label: 'Awaiting payment' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'cancelled', label: 'Cancelled' },
    { id: 'all', label: 'All' },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 phone:hidden">
        <div>
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">Bookings &amp; payments</h1>
          <p className="text-sm text-muted mt-0.5">
            Review receipts, see who is going, and open any booking for the joiner’s details.
          </p>
        </div>
        <button
          onClick={() => load()}
          className="inline-flex items-center gap-2 self-start rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-medium text-forest hover:bg-forest/5 transition-colors sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          Refresh
        </button>
      </div>

      {/* Figures */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Receipts to review', value: counts.review, tone: counts.review ? 'text-clay-deep' : 'text-forest', t: 'review' as Tab },
          { label: 'Awaiting payment', value: counts.unpaid, tone: 'text-forest', t: 'unpaid' as Tab },
          { label: 'Confirmed bookings', value: counts.confirmed, tone: 'text-forest', t: 'confirmed' as Tab },
          { label: 'Verified revenue', value: peso(revenue), tone: 'text-forest', t: null },
        ].map((k) => {
          const body = (
            <>
              <span className="block text-sm text-muted">{k.label}</span>
              <span className={`mt-1 block font-display text-2xl font-medium tabular-nums ${k.tone}`}>{k.value}</span>
            </>
          );
          return k.t ? (
            <button
              key={k.label}
              onClick={() => setTab(k.t!)}
              className={`rounded-2xl border bg-white px-4 py-3 phone:px-3.5 phone:py-3 text-left transition-colors hover:border-forest/30 ${
                tab === k.t ? 'border-forest/40' : 'border-forest/10'
              }`}
            >
              {body}
            </button>
          ) : (
            <div key={k.label} className="rounded-2xl border border-forest/10 bg-white px-4 py-3 phone:px-3.5 phone:py-3">
              {body}
            </div>
          );
        })}
      </div>

      {(loadError || actionError) && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {loadError || actionError}
        </p>
      )}

      {/* Tabs + search */}
      <div className="flex flex-col items-stretch justify-between gap-4 phone:gap-3 lg:flex-row lg:items-center">
        <div className="chip-row flex w-fit flex-wrap gap-1 rounded-2xl border border-forest/10 bg-white p-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                tab === id ? 'bg-forest text-white' : 'text-muted hover:text-forest'
              }`}
            >
              {label} <span className="tabular-nums opacity-70">{counts[id]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            placeholder="Search name, email, trip, reference number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-forest/15 bg-white py-2.5 pl-10 pr-4 text-sm text-forest placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/30"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
        {loading && !bookings.length ? (
          <TableSkeleton label="Loading bookings" columns={['w-32', 'w-40', 'w-8', 'w-24', 'w-20', 'w-16', 'w-4']} headClassName="border-b border-forest/10 bg-sand/60" />
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-sm text-muted">
            {search ? 'No bookings match that search.' : tab === 'review' ? 'No receipts waiting. You’re all caught up.' : 'No bookings here yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="stack-table w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-forest/10 bg-sand/60 text-sm text-muted">
                  <th className="px-6 py-2 font-medium">Joiner</th>
                  <th className="px-4 py-2 font-medium">Trip</th>
                  <th className="px-4 py-2 text-right font-medium">Pax</th>
                  <th className="px-4 py-2 text-right font-medium">Paid / total</th>
                  <th className="px-4 py-2 font-medium">Payment</th>
                  <th className="px-4 py-2 font-medium">Booked</th>
                  <th className="w-10 px-4 py-2" aria-label="Open" />
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/5">
                {filtered.map((b) => {
                  const u = userById.get(b.userId);
                  const pay = PAYMENT_LABEL[b.paymentStatus || 'unpaid'] || PAYMENT_LABEL.unpaid;
                  const paid = paidFor(b.id);
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setOpenId(b.id)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpenId(b.id))}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open booking for ${u?.name || b.participantNames[0]}`}
                      className={`cursor-pointer transition-colors hover:bg-sand/40 focus:bg-sand/40 focus:outline-none ${
                        b.status === 'cancelled' ? 'text-muted' : ''
                      }`}
                    >
                      <td className="px-6 py-2 phone:pr-8">
                        <span className="block font-medium text-forest">{u?.name || b.participantNames[0] || 'Unknown joiner'}</span>
                        <span className="block text-muted">{u?.email || `Account ${b.userId.slice(0, 8)}`}</span>
                      </td>
                      <td className="px-4 py-2 phone:mt-1.5">
                        <span className="block max-w-[16rem] truncate text-forest">{b.adventureTitle}</span>
                        <span className="block text-muted">{departure(b.date)}</span>
                      </td>
                      <td data-label="Pax" className="px-4 py-2 text-right tabular-nums">{b.participantCount}</td>
                      <td data-label="Paid / total" className="px-4 py-2 text-right tabular-nums phone:gap-1 phone:before:mr-auto">
                        <span className={paid >= (b.price || 0) && paid > 0 ? 'text-forest' : ''}>{peso(paid)}</span>
                        <span className="text-muted"> / {peso(b.price || 0)}</span>
                      </td>
                      <td data-label="Payment" className="px-4 py-2">
                        {b.status === 'cancelled' ? (
                          <Badge cls="bg-sand text-muted border-forest/15">Cancelled</Badge>
                        ) : (
                          <Badge cls={pay.cls}>{pay.label}</Badge>
                        )}
                      </td>
                      <td data-label="Booked" className="px-4 py-2 text-muted tabular-nums">{shortDate(b.createdAt)}</td>
                      <td className="px-4 py-2 text-muted phone:absolute phone:right-4 phone:top-5">
                        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking detail */}
      <Dialog
        open={!!open && !viewingSlip && !rejecting}
        onClose={() => setOpenId(null)}
        title={open ? open.adventureTitle : 'Booking'}
        description={open ? `${departure(open.date)} · ${BOOKING_LABEL[open.status] || open.status} · booking ${open.id}` : undefined}
        size="lg"
        footer={
          open ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              {open.status !== 'cancelled' ? (
                <button
                  type="button"
                  disabled={busy === open.id}
                  onClick={() => cancelBooking(open)}
                  className="rounded-full border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                >
                  Cancel booking
                </button>
              ) : (
                <span />
              )}
              <Link
                href={`/bookings/${open.id}`}
                target="_blank"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-forest/20 px-4 py-2.5 text-sm font-medium text-forest hover:bg-forest/5 transition-colors"
              >
                Open voucher
                <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>
          ) : undefined
        }
      >
        {open && (
          <div className="space-y-6">
            {/* Joiner */}
            <section>
              <h3 className="text-sm font-medium text-muted">Joiner</h3>
              <div className="mt-2 rounded-2xl border border-forest/10 bg-white p-4">
                <p className="font-display text-lg font-medium text-forest">{openUser?.name || open.participantNames[0]}</p>
                <div className="mt-2 flex flex-col gap-1.5 text-sm">
                  {openUser?.email && (
                    <a href={`mailto:${openUser.email}`} className="inline-flex items-center gap-2 text-forest hover:underline">
                      <Mail className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      {openUser.email}
                    </a>
                  )}
                  {openUser?.phone ? (
                    <a href={`tel:${openUser.phone}`} className="inline-flex items-center gap-2 text-forest hover:underline">
                      <Phone className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      {openUser.phone}
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Phone className="h-4 w-4" strokeWidth={1.5} />
                      No phone on file
                    </span>
                  )}
                  {openUser?.emergencyContact && (
                    <span className="inline-flex items-center gap-2 text-forest">
                      <ShieldAlert className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      Emergency: {openUser.emergencyContact}
                    </span>
                  )}
                  {openUser?.createdAt && <span className="text-muted">Member since {shortDate(openUser.createdAt)}</span>}
                  {!openUser && <span className="text-muted">Account details aren’t available for this booking</span>}
                </div>
              </div>
            </section>

            {/* Booking */}
            <section>
              <h3 className="text-sm font-medium text-muted">Booking</h3>
              <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Total', peso(open.price || 0)],
                  [`Deposit (${depositPct}%)`, peso(((open.price || 0) * depositPct) / 100)],
                  ['Paid', peso(paidFor(open.id))],
                  ['Balance', peso(Math.max(0, (open.price || 0) - paidFor(open.id)))],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-forest/10 bg-white p-3">
                    <dt className="text-sm text-muted">{k}</dt>
                    <dd className="font-display text-lg font-medium tabular-nums text-forest">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 rounded-xl border border-forest/10 bg-white p-3 text-sm">
                <p className="flex items-center gap-2 text-muted">
                  <Users className="h-4 w-4" strokeWidth={1.5} />
                  {open.participantCount} joiner{open.participantCount === 1 ? '' : 's'}
                  {' · '}waiver {open.waiverSigned ? 'signed' : 'not signed'}
                  {' · '}{open.checkedIn ? 'checked in' : 'not checked in'}
                  {' · '}booked {dateTime(open.createdAt)}
                </p>
                <p className="mt-1.5 text-forest">{open.participantNames.join(', ')}</p>
              </div>
            </section>

            {/* Payments */}
            <section>
              <h3 className="text-sm font-medium text-muted">Payments</h3>
              {openReceipts.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-forest/20 p-4 text-sm text-muted">
                  No receipt uploaded yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {openReceipts.map((r) => {
                    const st = RECEIPT_LABEL[r.status];
                    return (
                      <li key={r.id} className="flex gap-4 phone:gap-3 rounded-2xl border border-forest/10 bg-white p-3">
                        <button
                          type="button"
                          onClick={() => setViewingSlip(r)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-forest/15 bg-sand"
                          title="View receipt"
                        >
                          <img src={r.receiptUrl} alt="Payment receipt" className="h-full w-full object-cover" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-lg font-medium tabular-nums text-forest">{peso(r.amount)}</span>
                            <Badge cls={st.cls}>{st.label}</Badge>
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                            {r.paymentMethod === 'gcash' || r.paymentMethod === 'maya' ? (
                              <Smartphone className="h-3.5 w-3.5" strokeWidth={1.5} />
                            ) : (
                              <Building2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            )}
                            {r.paymentMethod.toUpperCase()}
                            <span>·</span>
                            <span className="font-mono text-forest">{r.referenceNumber || 'No ref'}</span>
                            <span>·</span>
                            {dateTime(r.submittedAt)}
                          </p>
                          {r.notes && <p className="mt-1 text-sm text-forest">“{r.notes}”</p>}
                          {r.status === 'rejected' && r.rejectionReason && (
                            <p className="mt-1 text-sm text-rose-800">Reason: {r.rejectionReason}</p>
                          )}
                          {r.status === 'submitted' && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={busy === r.id}
                                onClick={() => approve(r)}
                                className="rounded-full bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-light disabled:opacity-50 transition-colors"
                              >
                                {busy === r.id ? 'Approving…' : `Approve ${peso(r.amount)}`}
                              </button>
                              <button
                                type="button"
                                disabled={busy === r.id}
                                onClick={() => setRejecting(r)}
                                className="rounded-full border border-rose-200 px-4 py-2 text-sm font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-2 text-sm text-muted">Match the amount and reference number in your GCash or bank app before approving.</p>
            </section>
          </div>
        )}
      </Dialog>

      {/* Full-size receipt */}
      <Dialog
        open={!!viewingSlip}
        onClose={() => setViewingSlip(null)}
        title="Receipt"
        description={viewingSlip ? `${peso(viewingSlip.amount)} · ${viewingSlip.paymentMethod.toUpperCase()}${viewingSlip.referenceNumber ? ` · ref ${viewingSlip.referenceNumber}` : ''}` : undefined}
        size="lg"
      >
        {viewingSlip && (
          <a href={viewingSlip.receiptUrl} target="_blank" rel="noreferrer" className="grid place-items-center overflow-hidden rounded-2xl border border-forest/15 bg-forest-night">
            <img src={viewingSlip.receiptUrl} alt="Payment receipt uploaded by joiner" className="max-h-[70dvh] w-auto object-contain" />
          </a>
        )}
      </Dialog>

      {/* Rejection reason */}
      <Dialog
        open={!!rejecting}
        onClose={() => { setRejecting(null); setRejectionReason(''); setRejectTried(false); }}
        title="Reject payment"
        description="The joiner sees this reason and can upload a new receipt."
        size="sm"
        dismissible={!rejectionReason.trim()}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setRejecting(null); setRejectionReason(''); setRejectTried(false); }}
              className="rounded-full border border-forest/20 px-4 py-2.5 text-sm font-medium"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy === rejecting?.id}
              onClick={reject}
              className="rounded-full bg-rose-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-40 transition-colors"
            >
              Reject payment
            </button>
          </div>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {['Reference number not found', 'Amount doesn’t match', 'Screenshot is unreadable', 'Sent to wrong account'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRejectionReason(r)}
              className={`rounded-full border px-3 py-1.5 text-sm ${rejectionReason === r ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-white'}`}
            >
              {r}
            </button>
          ))}
        </div>
        <label htmlFor="reject-reason" className="mb-1.5 block text-sm font-medium">Reason</label>
        <textarea
          id="reject-reason"
          rows={3}
          placeholder="Pick one above or write your own"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          aria-invalid={rejectTried && !rejectionReason.trim() ? true : undefined}
          aria-describedby={rejectTried && !rejectionReason.trim() ? 'reject-reason-error' : undefined}
          className="w-full rounded-2xl border border-forest/20 bg-white p-3 text-base focus:outline-none focus:ring-2 focus:ring-forest/30"
        />
        <FieldError id="reject-reason-error" message={rejectTried && !rejectionReason.trim() ? 'Add a reason so the joiner knows what to fix.' : undefined} />
      </Dialog>

      {confirmDialog}
    </main>
  );
}
