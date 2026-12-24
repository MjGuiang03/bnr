'use client';

import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { CheckCircle2, LifeBuoy, Mail, RefreshCw, Search, Ticket } from 'lucide-react';
import { getAllSupportTickets, resolveSupportTicket } from '@/frontend/data/client';
import type { SupportTicket } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import LoadError from '@/frontend/components/admin/LoadError';

// Messages travelers send from Help & support. Admins reply by email, then mark the ticket resolved,
// which notifies the traveler (notify.supportTicketResolved).

type StatusFilter = 'open' | 'resolved' | 'all';

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Hours since the ticket was sent, for "waiting" labels on open tickets. */
const hoursWaiting = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000));
const waitingLabel = (h: number) => (h < 1 ? 'Just now' : h < 24 ? `Waiting ${h} h` : `Waiting ${Math.floor(h / 24)} d`);

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [searchTerm, setSearchTerm] = useState('');
  const { confirm, confirmDialog } = useConfirm();

  const loadTickets = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setTickets(await getAllSupportTickets());
    } catch (e) {
      console.error(e);
      setLoadError(friendlyError(e, 'We couldn’t load the support tickets.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleResolve = async (t: SupportTicket) => {
    const ok = await confirm({
      title: 'Mark as resolved?',
      message: `${t.userName} gets a notification that “${t.subject}” is resolved. Reply to them by email first if they need an answer.`,
      confirmLabel: 'Mark resolved',
    });
    if (!ok) return;
    setBusy(t.id);
    setActionError(null);
    try {
      await resolveSupportTicket(t.id);
      setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: 'resolved' } : x)));
    } catch (e) {
      console.error(e);
      setActionError(ruleOrFriendlyError(e, 'We couldn’t mark that ticket resolved. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const openCount = tickets.filter((t) => t.status === 'open').length;
  const resolvedCount = tickets.length - openCount;
  const term = searchTerm.trim().toLowerCase();
  const filtered = tickets
    .filter(
      (t) =>
        (statusFilter === 'all' || t.status === statusFilter) &&
        (!term ||
          t.subject.toLowerCase().includes(term) ||
          t.message.toLowerCase().includes(term) ||
          t.userName.toLowerCase().includes(term) ||
          t.userEmail.toLowerCase().includes(term))
    )
    // Open tickets: oldest first, so the longest wait is on top. Otherwise newest first.
    .sort((a, b) =>
      statusFilter === 'open' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)
    );

  const filters: { key: StatusFilter; label: string }[] = [
    { key: 'open', label: `Open (${openCount})` },
    { key: 'resolved', label: `Resolved (${resolvedCount})` },
    { key: 'all', label: `All (${tickets.length})` },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">Support tickets</h1>
          <p className="text-sm text-muted mt-0.5">
            Messages from Help &amp; support. Reply by email, then mark the ticket resolved to let the traveler know.
          </p>
        </div>
        <button
          onClick={loadTickets}
          className="self-start sm:self-auto p-2.5 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
          title="Refresh tickets"
          aria-label="Refresh tickets"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadTickets} retrying={loading} />}
      {actionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {actionError}
        </p>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 phone:gap-3">
        <div className="chip-row flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-forest/10 w-fit">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              aria-pressed={statusFilter === f.key}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors tabular-nums ${
                statusFilter === f.key ? 'bg-forest text-white shadow-sm' : 'text-muted hover:text-forest'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative max-w-xs phone:max-w-none w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search subject, message, traveler…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search tickets"
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-forest/15 bg-white text-xs text-forest placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest"
          />
        </div>
      </div>

      {/* Tickets */}
      <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
        {loading ? (
          <TableSkeleton label="Loading support tickets" columns={['w-40', 'w-64', 'w-28', 'w-24']} />
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            {statusFilter === 'open' && !term ? (
              <CheckCircle2 className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            ) : (
              <LifeBuoy className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            )}
            <h3 className="font-display text-lg font-medium text-forest">
              {term ? 'No tickets match your search' : statusFilter === 'open' ? 'No open tickets' : 'No tickets here yet'}
            </h3>
            <p className="text-sm text-muted mt-0.5">
              {term
                ? 'Try another word.'
                : statusFilter === 'open'
                ? 'Every message from travelers has been handled.'
                : 'Travelers send messages from Help & support in their account.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-forest/5">
            {filtered.map((t) => {
              const open = t.status === 'open';
              const waited = hoursWaiting(t.createdAt);
              const replyHref = `mailto:${t.userEmail}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`;
              return (
                <li key={t.id} className="px-5 py-4 phone:px-4">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h2 className="font-medium text-forest break-words">{t.subject}</h2>
                        {open ? (
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${
                              waited >= 24 ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {waitingLabel(waited)}
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-800 border-emerald-200">
                            Resolved
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {t.userName} · <span className="break-all">{t.userEmail}</span> · {when(t.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 phone:w-full">
                      <a
                        href={replyHref}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-forest/20 bg-white px-3 text-xs font-medium text-forest hover:bg-forest/5 transition-colors phone:flex-1 phone:justify-center phone:h-9"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Reply by email
                      </a>
                      {open && (
                        <button
                          type="button"
                          onClick={() => handleResolve(t)}
                          disabled={busy === t.id}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-forest px-3 text-xs font-medium text-white hover:bg-forest-light transition-colors disabled:opacity-50 phone:flex-1 phone:justify-center phone:h-9"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {busy === t.id ? 'Saving…' : 'Mark resolved'}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-forest/85 whitespace-pre-line break-words">{t.message}</p>
                  {t.bookingId && (
                    <Link
                      href={`/admin/bookings?booking=${encodeURIComponent(t.bookingId)}`}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:text-clay"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      Open the related booking
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {confirmDialog}
    </main>
  );
}
