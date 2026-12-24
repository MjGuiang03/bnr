'use client';

import { toast } from 'sonner';
import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';
import { Skeleton } from '@/frontend/components/ui/Skeleton';

import FieldError from '@/frontend/components/ui/FieldError';
import { memo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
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
import { updateBookingStatus, updatePaymentReceiptStatus } from '@/frontend/data/client';
import { refreshRpc, useRpc } from '@/frontend/data/hooks';
import type { BookingListRow, BookingTab as Tab, PaymentReceipt } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import Dialog from '@/frontend/components/ui/Dialog';
import Pagination from '@/frontend/components/ui/Pagination';
import SearchInput from '@/frontend/components/ui/SearchInput';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { useDebouncedValue } from '@/frontend/hooks/useDebouncedValue';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';

const TABS: { id: Tab; label: string }[] = [
  { id: 'review', label: 'To review' },
  { id: 'unpaid', label: 'Awaiting payment' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' },
];
const TAB_IDS = TABS.map((t) => t.id);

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
const REJECT_REASONS = ['Reference number not found', 'Amount doesn’t match', 'Screenshot is unreadable', 'Sent to wrong account'];

const Badge = ({ cls, children }: { cls: string; children: React.ReactNode }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>
    {children}
  </span>
);

// ?tab=review and ?booking=<id> let other admin pages link straight in. Read once, without an effect:
// the server render has no URL (null), so rows are asked for only once it is known.
const noSubscribe = () => () => {};
const useUrlSearch = () => useSyncExternalStore(noSubscribe, () => window.location.search, () => null);

/** One table row. Memoized, so typing in the search box or opening a dialog does not re-render the table. */
const BookingRow = memo(function BookingRow({ b, onOpen }: { b: BookingListRow; onOpen: (id: string) => void }) {
  const pay = PAYMENT_LABEL[b.paymentStatus || 'unpaid'] || PAYMENT_LABEL.unpaid;
  const name = b.joinerName || b.leadName;
  return (
    <tr
      onClick={() => onOpen(b.id)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(b.id))}
      tabIndex={0}
      role="button"
      aria-label={`Open booking for ${name}`}
      className={`cursor-pointer transition-colors hover:bg-sand/40 focus:bg-sand/40 focus:outline-none ${
        b.status === 'cancelled' ? 'text-muted' : ''
      }`}
    >
      <td className="px-6 py-2 phone:pr-8">
        <span className="block font-medium text-forest">{name || 'Unknown joiner'}</span>
        <span className="block text-muted">{b.joinerEmail || `Account ${b.userId.slice(0, 8)}`}</span>
      </td>
      <td className="px-4 py-2 phone:mt-1.5">
        <span className="block max-w-[16rem] truncate text-forest">{b.adventureTitle}</span>
        <span className="block text-muted">{departure(b.date)}</span>
      </td>
      <td data-label="Pax" className="px-4 py-2 text-right tabular-nums">{b.participantCount}</td>
      <td data-label="Paid / total" className="px-4 py-2 text-right tabular-nums phone:gap-1 phone:before:mr-auto">
        <span className={b.paid >= (b.price || 0) && b.paid > 0 ? 'text-forest' : ''}>{peso(b.paid)}</span>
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
});

/** The rejection form keeps its own state, so typing a reason re-renders only this dialog. */
function RejectDialog({
  receipt,
  joinerName,
  onClose,
  onRejected,
}: {
  receipt: PaymentReceipt | null;
  joinerName?: string;
  onClose: () => void;
  onRejected: () => Promise<unknown>;
}) {
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setReason('');
    setTried(false);
    setError(null);
    onClose();
  };

  const reject = async () => {
    if (!receipt) return;
    if (!reason.trim()) {
      setTried(true);
      document.getElementById('reject-reason')?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updatePaymentReceiptStatus(receipt.id, 'rejected', reason.trim());
      close();
      await onRejected();
      toast('Payment rejected', {
        description: `${peso(receipt.amount)} from ${joinerName || 'the joiner'}. They’ve been asked to upload a new receipt.`,
      });
    } catch (e) {
      setError(friendlyError(e, 'We couldn’t reject that payment. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const missing = tried && !reason.trim();
  return (
    <Dialog
      open={!!receipt}
      onClose={close}
      title="Reject payment"
      description="The joiner sees this reason and can upload a new receipt."
      size="sm"
      dismissible={!reason.trim()}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-full border border-forest/20 px-4 py-2.5 text-sm font-medium">
            Back
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={reject}
            className="rounded-full bg-rose-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-40 transition-colors"
          >
            Reject payment
          </button>
        </div>
      }
    >
      {error && (
        <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        {REJECT_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setReason(r)}
            className={`rounded-full border px-3 py-1.5 text-sm ${reason === r ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-white'}`}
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
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        aria-invalid={missing ? true : undefined}
        aria-describedby={missing ? 'reject-reason-error' : undefined}
        className="w-full rounded-2xl border border-forest/20 bg-white p-3 text-base focus:outline-none focus:ring-2 focus:ring-forest/30"
      />
      <FieldError id="reject-reason-error" message={missing ? 'Add a reason so the joiner knows what to fix.' : undefined} />
    </Dialog>
  );
}

export default function AdminBookingsPage() {
  const search = useUrlSearch();
  const params = search === null ? null : new URLSearchParams(search);
  const urlTab = params?.get('tab') as Tab | null | undefined;
  const linkedTab = urlTab && TAB_IDS.includes(urlTab) ? urlTab : null;

  // Without a tab in the URL or a click, the server opens "To review" while receipts wait ('auto').
  const [pickedTab, setPickedTab] = useState<Tab | null>(null);
  const tabArg: Tab | 'auto' = pickedTab ?? linkedTab ?? 'auto';
  const [searchText, setSearchText] = useState('');
  const q = useDebouncedValue(searchText.trim(), 300);

  // A new tab or search starts again at page 1 (no effect needed: the page belongs to its filter).
  const filterKey = `${tabArg}|${q}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const tableRef = useRef<HTMLDivElement>(null);

  const list = useRpc(params ? 'listBookings' : null, [{ tab: tabArg, q, page }], { keepPreviousData: true });
  const data = list.data;
  const shownTab: Tab = pickedTab ?? linkedTab ?? data?.tab ?? 'all';
  const counts = data?.counts ?? { review: 0, unpaid: 0, confirmed: 0, cancelled: 0, all: 0 };
  const loadError = list.error ? friendlyError(list.error, 'We couldn’t load bookings. Refresh to try again.') : null;
  // Rows of the last answer stay on screen, dimmed, while the next tab, page or search loads.
  const stale = list.isLoading && !!data;

  // A page past the end (rows were removed) moves back to the last page.
  if (data && !list.isLoading && data.page === page && page > 1 && data.rows.length === 0 && data.total > 0) {
    setPaging({ key: filterKey, page: Math.ceil(data.total / data.pageSize) });
  }

  // The open booking: a click, or ?booking=<id> until the dialog is closed.
  const [openPick, setOpenPick] = useState<string | null | undefined>(undefined);
  const openId = openPick === undefined ? (params?.get('booking') ?? null) : openPick;
  const detail = useRpc(openId ? 'getBookingDetail' : null, [openId ?? '']);
  const info = detail.data ?? null;
  const open = info?.booking ?? null;
  const openRow = data?.rows.find((b) => b.id === openId);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [viewingSlip, setViewingSlip] = useState<PaymentReceipt | null>(null);
  const [rejecting, setRejecting] = useState<PaymentReceipt | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  const pickTab = (t: Tab) => setPickedTab(t);

  /** After an approve, reject or cancel: the open booking and the list (rows and tab counts) again. */
  const afterChange = () => Promise.all([detail.mutate(), refreshRpc('listBookings')]);
  const refresh = () => void Promise.all([list.mutate(), openId ? detail.mutate() : null]);

  // --- Actions ---

  const approve = async (r: PaymentReceipt) => {
    setBusy(r.id);
    setActionError(null);
    try {
      await updatePaymentReceiptStatus(r.id, 'verified');
      await afterChange();
      toast.success('Payment verified', {
        description: `${peso(r.amount)} from ${info?.joiner?.name || 'the joiner'} · ${r.adventureTitle}. They’ve been notified.`,
      });
    } catch (e: any) {
      // Keep the server's reason (e.g. not enough seats to reactivate a cancelled booking).
      setActionError(ruleOrFriendlyError(e, 'We couldn’t approve that payment. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const cancelBooking = async () => {
    if (!open || !info) return;
    const paid = info.paid;
    const ok = await confirm({
      title: 'Cancel this booking?',
      message: `${open.adventureTitle} for ${open.participantCount} joiner${open.participantCount === 1 ? '' : 's'}. Their seats go back on sale.${
        paid ? ` They already paid ${peso(paid)}; arrange the refund or transfer separately.` : ''
      }`,
      confirmLabel: 'Cancel booking',
      danger: true,
    });
    if (!ok) return;
    setBusy(open.id);
    setActionError(null);
    try {
      await updateBookingStatus(open.id, 'cancelled');
      await afterChange();
    } catch (e: any) {
      setActionError(friendlyError(e, 'We couldn’t cancel that booking. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const title = open?.adventureTitle ?? openRow?.adventureTitle ?? 'Booking';
  const headline = open ?? openRow;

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
          onClick={refresh}
          className="inline-flex items-center gap-2 self-start rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-medium text-forest hover:bg-forest/5 transition-colors sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${list.isValidating ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          Refresh
        </button>
      </div>

      {/* Figures */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Receipts to review', value: counts.review, tone: counts.review ? 'text-clay-deep' : 'text-forest', t: 'review' as Tab },
          { label: 'Awaiting payment', value: counts.unpaid, tone: 'text-forest', t: 'unpaid' as Tab },
          { label: 'Confirmed bookings', value: counts.confirmed, tone: 'text-forest', t: 'confirmed' as Tab },
          { label: 'Verified revenue', value: peso(data?.revenue ?? 0), tone: 'text-forest', t: null },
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
              onClick={() => pickTab(k.t!)}
              className={`rounded-2xl border bg-white px-4 py-3 phone:px-3.5 phone:py-3 text-left transition-colors hover:border-forest/30 ${
                shownTab === k.t ? 'border-forest/40' : 'border-forest/10'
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
              onClick={() => pickTab(id)}
              aria-pressed={shownTab === id}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                shownTab === id ? 'bg-forest text-white' : 'text-muted hover:text-forest'
              }`}
            >
              {label} <span className="tabular-nums opacity-70">{counts[id]}</span>
            </button>
          ))}
        </div>
        <SearchInput
          value={searchText}
          onChange={setSearchText}
          label="Search bookings"
          placeholder="Search name, email, trip, reference number"
          className="w-full lg:max-w-sm"
        />
      </div>

      {/* Table */}
      <div
        ref={tableRef}
        tabIndex={-1}
        aria-busy={stale}
        className={`overflow-hidden rounded-2xl border border-forest/10 bg-white transition-opacity focus:outline-none ${stale ? 'opacity-60' : ''}`}
      >
        {!data ? (
          <TableSkeleton label="Loading bookings" columns={['w-32', 'w-40', 'w-8', 'w-24', 'w-20', 'w-16', 'w-4']} headClassName="border-b border-forest/10 bg-sand/60" />
        ) : data.rows.length === 0 ? (
          <div className="p-16 text-center text-sm text-muted">
            {q ? 'No bookings match that search.' : shownTab === 'review' ? 'No receipts waiting. You’re all caught up.' : 'No bookings here yet.'}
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
                {data.rows.map((b) => (
                  <BookingRow key={b.id} b={b} onOpen={setOpenPick} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {data && (
        <Pagination
          page={page}
          pageSize={ROWS_PER_PAGE}
          total={data.total}
          onPageChange={(p) => setPaging({ key: filterKey, page: p })}
          listRef={tableRef}
          noun="bookings"
        />
      )}

      {/* Booking detail */}
      <Dialog
        open={!!openId && !viewingSlip && !rejecting}
        onClose={() => setOpenPick(null)}
        title={title}
        description={headline ? `${departure(headline.date)} · ${BOOKING_LABEL[headline.status] || headline.status} · booking ${headline.id}` : undefined}
        size="lg"
        footer={
          open ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              {open.status !== 'cancelled' ? (
                <button
                  type="button"
                  disabled={busy === open.id}
                  onClick={cancelBooking}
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
        {!info ? (
          detail.error ? (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {friendlyError(detail.error, 'We couldn’t load this booking. Try again.')}
            </p>
          ) : detail.data === null ? (
            <p className="text-sm text-muted">This booking no longer exists.</p>
          ) : (
            <div className="space-y-4" aria-busy="true" aria-label="Loading booking">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          )
        ) : open && (
          <div className="space-y-6">
            {/* Joiner */}
            <section>
              <h3 className="text-sm font-medium text-muted">Joiner</h3>
              <div className="mt-2 rounded-2xl border border-forest/10 bg-white p-4">
                <p className="font-display text-lg font-medium text-forest">{info.joiner?.name || open.participantNames[0]}</p>
                <div className="mt-2 flex flex-col gap-1.5 text-sm">
                  {info.joiner?.email && (
                    <a href={`mailto:${info.joiner.email}`} className="inline-flex items-center gap-2 text-forest hover:underline">
                      <Mail className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      {info.joiner.email}
                    </a>
                  )}
                  {info.joiner?.phone ? (
                    <a href={`tel:${info.joiner.phone}`} className="inline-flex items-center gap-2 text-forest hover:underline">
                      <Phone className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      {info.joiner.phone}
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Phone className="h-4 w-4" strokeWidth={1.5} />
                      No phone on file
                    </span>
                  )}
                  {info.joiner?.emergencyContact && (
                    <span className="inline-flex items-center gap-2 text-forest">
                      <ShieldAlert className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      Emergency: {info.joiner.emergencyContact}
                    </span>
                  )}
                  {info.joiner?.createdAt && <span className="text-muted">Member since {shortDate(info.joiner.createdAt)}</span>}
                  {!info.joiner && <span className="text-muted">Account details aren’t available for this booking</span>}
                </div>
              </div>
            </section>

            {/* Booking */}
            <section>
              <h3 className="text-sm font-medium text-muted">Booking</h3>
              <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Total', peso(open.price || 0)],
                  [`Deposit (${info.depositPercentage}%)`, peso(((open.price || 0) * info.depositPercentage) / 100)],
                  ['Paid', peso(info.paid)],
                  ['Balance', peso(Math.max(0, (open.price || 0) - info.paid))],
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
              {info.receipts.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-forest/20 p-4 text-sm text-muted">
                  No receipt uploaded yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {info.receipts.map((r) => {
                    const st = RECEIPT_LABEL[r.status];
                    return (
                      <li key={r.id} className="flex gap-4 phone:gap-3 rounded-2xl border border-forest/10 bg-white p-3">
                        <button
                          type="button"
                          onClick={() => setViewingSlip(r)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-forest/15 bg-sand"
                          title="View receipt"
                        >
                          {/* The image loads only now, through an access check (/api/media/receipt). */}
                          <img src={r.receiptUrl} alt="Payment receipt" width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-cover" />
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
            <img src={viewingSlip.receiptUrl} alt="Payment receipt uploaded by joiner" decoding="async" className="max-h-[70dvh] w-auto object-contain" />
          </a>
        )}
      </Dialog>

      {/* Rejection reason */}
      <RejectDialog
        receipt={rejecting}
        joinerName={info?.joiner?.name}
        onClose={() => setRejecting(null)}
        onRejected={afterChange}
      />

      {confirmDialog}
    </main>
  );
}
