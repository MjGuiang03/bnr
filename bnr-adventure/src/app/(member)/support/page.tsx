'use client';

import { SupportPolicySkeleton, SupportTicketsSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

import { useState, useEffect } from 'react';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import {
  HelpCircle,
  Search,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  ChevronDown,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import {
  getSystemConfig,
  getAllSupportTickets,
  createSupportTicket,
} from '@/frontend/data/client';
import { SystemConfig, SupportTicket } from '@/shared/types';

import { supportTicketSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
const trailFaqs = [
  {
    q: 'How do downpayments and slot reservations work?',
    a: 'Slots are held temporarily upon booking. Submitting a 50% downpayment via GCash, Maya, or Bank Transfer secures your DENR permit and van seat. Remaining balances may be settled prior to or on jump-off day.',
  },
  {
    q: 'What happens if there is a typhoon or DENR trail closure?',
    a: 'Safety comes first. In the event of PAGASA storm signals or official DENR trail closures, all deposits are 100% refundable or freely rebookable to your preferred future weekend batch.',
  },
  {
    q: 'Can I transfer my slot to a friend if I cannot make it?',
    a: 'Yes. Confirmed slots are transferable to another participant at least 48 hours before departure so we can update the DENR passenger manifest and digital waiver.',
  },
  {
    q: 'What gear should beginners bring on day hikes?',
    a: 'Bring sturdy trail shoes, 2L–3L water, a headlamp (for dawn assaults), rain poncho, trail snacks, and a trash bag for Leave-No-Trace compliance. Full checklists are available inside your Booking Prep Hub.',
  },
];

export default function SupportCenterPage() {
  const { currentUser, loading: authLoading, logout } = useAppAuth();
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Ticket form
  const [subject, setSubject] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [message, setMessage] = useState('');
  const [ticketError, setTicketError] = useState<string | null>(null);
  const v = useFormValidation(supportTicketSchema, { subject, message, bookingId });
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    getSystemConfig().then(setConfig).finally(() => setConfigLoading(false));
    if (!authLoading && currentUser) {
      getAllSupportTickets(currentUser.id).then(setTickets).finally(() => setTicketsLoading(false));
    } else if (!authLoading) {
      setTicketsLoading(false);
    }
  }, [authLoading, currentUser]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError(null);
    if (!currentUser || !v.submit()) return;

    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        bookingId: bookingId.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      setSubject('');
      setBookingId('');
      setMessage('');
      v.reset();
      setSentSuccess(true);
      setTimeout(() => setSentSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      setTicketError(ruleOrFriendlyError(err, 'We couldn’t send your inquiry. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFaqs = trailFaqs.filter(
    (f) =>
      !searchTerm ||
      f.q.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.a.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-sand font-manrope text-forest flex flex-col">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col lg:flex-row">
        <AppSidebar
          currentUser={currentUser}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={logout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8 phone:p-4">
          <div className="phone:hidden">
            <p className="text-xs font-semibold text-clay">
              Explorer assistance
            </p>
            <h1 className="font-display text-3xl font-semibold text-forest tracking-tight mt-1">
              Help Center &amp; Trail Support
            </h1>
            <p className="text-xs text-muted mt-1">
              Find answers on gear, permits, and weather policies, or send a direct inquiry to our base camp team.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 phone:!mt-0 phone:gap-6">
            {/* Left: FAQs + Policies */}
            <div className="lg:col-span-7 space-y-6 phone:space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  placeholder="Search FAQs (e.g. refund, typhoon, gear, transfer)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-forest/15 bg-white text-xs text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                />
              </div>

              <div className="space-y-3">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-forest/10 overflow-hidden shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full p-5 phone:p-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm text-forest"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 phone:px-4 phone:pb-4 phone:text-sm text-xs text-muted leading-relaxed border-t border-forest/5 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {configLoading && <SupportPolicySkeleton />}
              {config && (
                <div className="bg-forest text-white rounded-2xl p-6 phone:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center gap-2 text-moss">
                    <ShieldAlert className="w-4 h-4" />
                    <span className="text-xs font-semibold">
                      Operations &amp; Cancellation Policy
                    </span>
                  </div>
                  <p className="text-xs phone:text-sm text-white/80 leading-relaxed">
                    {config.cancellationPolicy}
                  </p>
                  <div className="pt-3 border-t border-white/15 flex flex-wrap gap-4 phone:gap-y-6 phone:py-3 phone:text-sm text-xs">
                    <a href={`tel:${config.emergencyHotline.replace(/[^\d+]/g, '')}`} className="tap flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-moss" />
                      {config.emergencyHotline}
                    </a>
                    <a href={`mailto:${config.supportEmail}`} className="tap flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-moss" />
                      {config.supportEmail}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Submit Inquiry Form + Ticket History */}
            <div className="lg:col-span-5 space-y-6 phone:space-y-4">
              <form
                onSubmit={handleSubmitTicket}
                noValidate
                className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-4 text-xs"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-clay" />
                  <h2 className="font-display text-lg font-semibold text-forest">
                    Send an Inquiry
                  </h2>
                </div>

                {sentSuccess && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Inquiry received. Our coordinators will respond shortly.
                  </div>
                )}
                {ticketError && (
                  <p role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">{ticketError}</p>
                )}

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Slot transfer request or gear inquiry"
                    value={subject}
                    maxLength={120}
                    {...v.field('subject')}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...v.errorProps('subject')} />
                </div>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Booking ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. booking-176..."
                    value={bookingId}
                    maxLength={100}
                    {...v.field('bookingId')}
                    onChange={(e) => setBookingId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-forest/20 bg-sand/40 font-mono text-forest focus:outline-none"
                  />
                  <FieldError {...v.errorProps('bookingId')} />
                </div>

                <div>
                  <label className="font-semibold text-forest/75 block mb-1">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe how we can assist your upcoming trip..."
                    value={message}
                    maxLength={2000}
                    {...v.field('message')}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-forest/20 bg-sand/40 text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...v.errorProps('message')} />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-forest hover:bg-forest-deep text-white font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Sending...' : 'Submit Support Inquiry'}
                </button>
              </form>

              {/* Recent Inquiries */}
              <div className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-3">
                <h3 className="font-display text-base font-semibold text-forest">
                  Your Support Tickets{ticketsLoading ? '' : ` (${tickets.length})`}
                </h3>
                {ticketsLoading ? (
                  <SupportTicketsSkeleton />
                ) : tickets.length === 0 ? (
                  <p className="text-xs text-muted">No inquiries submitted yet</p>
                ) : (
                  <div className="space-y-2.5">
                    {tickets.map((t) => (
                      <div
                        key={t.id}
                        className="p-3.5 rounded-2xl bg-sand/60 border border-forest/10 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-forest">{t.subject}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              t.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <p className="text-muted line-clamp-2">{t.message}</p>
                        <div className="text-xs text-muted flex items-center gap-1 pt-1">
                          <Clock className="w-3 h-3" />
                          {new Date(t.createdAt).toLocaleDateString('en-PH')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
