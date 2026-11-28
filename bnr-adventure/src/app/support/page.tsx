'use client';

import { useState, useEffect } from 'react';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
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
} from '@/lib/db';
import { SystemConfig, SupportTicket } from '@/types';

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
    a: 'Yes! Confirmed slots are transferable to another participant at least 48 hours before departure so we can update the DENR passenger manifest and digital waiver.',
  },
  {
    q: 'What gear should beginners bring on day hikes?',
    a: 'Bring sturdy trail shoes, 2L–3L water, a headlamp (for dawn assaults), rain poncho, trail snacks, and a trash bag for Leave-No-Trace compliance. Full checklists are available inside your Booking Prep Hub.',
  },
];

export default function SupportCenterPage() {
  const { currentUser, loading: authLoading, logout } = useAppAuth();
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Ticket form
  const [subject, setSubject] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    getSystemConfig().then(setConfig);
    if (!authLoading && currentUser) {
      getAllSupportTickets(currentUser.id).then(setTickets);
    }
  }, [authLoading, currentUser]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !subject.trim() || !message.trim()) return;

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
      setSentSuccess(true);
      setTimeout(() => setSentSuccess(false), 4000);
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
    <div className="min-h-screen bg-[#f4f0e6] font-manrope text-[#183a2b] flex flex-col">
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
              Explorer Assistance
            </p>
            <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
              Help Center &amp; Trail Support
            </h1>
            <p className="text-xs text-[#667068] mt-1">
              Find answers on gear, permits, and weather policies, or send a direct inquiry to our base camp team.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: FAQs + Policies */}
            <div className="lg:col-span-7 space-y-6">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#667068]" />
                <input
                  type="text"
                  placeholder="Search FAQs (e.g. refund, typhoon, gear, transfer)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#183a2b]/15 bg-white text-xs text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                />
              </div>

              <div className="space-y-3">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full p-5 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm text-[#183a2b]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 text-xs text-[#667068] leading-relaxed border-t border-[#183a2b]/5 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {config && (
                <div className="bg-[#183a2b] text-white rounded-3xl p-6 space-y-3 shadow-sm">
                  <div className="flex items-center gap-2 text-[#d7dfc8]">
                    <ShieldAlert className="w-4 h-4" />
                    <span className="text-[11px] font-bold uppercase tracking-widest">
                      Operations &amp; Cancellation Policy
                    </span>
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed">
                    {config.cancellationPolicy}
                  </p>
                  <div className="pt-3 border-t border-white/15 flex flex-wrap gap-4 text-xs">
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#d7dfc8]" />
                      {config.emergencyHotline}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#d7dfc8]" />
                      {config.supportEmail}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Submit Inquiry Form + Ticket History */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleSubmitTicket}
                className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 shadow-sm space-y-4 text-xs"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#c56a43]" />
                  <h2 className="font-display text-lg font-bold text-[#183a2b]">
                    Send an Inquiry
                  </h2>
                </div>

                {sentSuccess && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Inquiry received! Our coordinators will respond shortly.
                  </div>
                )}

                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Slot transfer request or gear inquiry"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>

                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1">
                    Booking ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. booking-176..."
                    value={bookingId}
                    onChange={(e) => setBookingId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 font-mono text-[#183a2b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe how we can assist your upcoming trip..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/40 text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Sending...' : 'Submit Support Inquiry'}
                </button>
              </form>

              {/* Recent Inquiries */}
              <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 shadow-sm space-y-3">
                <h3 className="font-display text-base font-bold text-[#183a2b]">
                  Your Support Tickets ({tickets.length})
                </h3>
                {tickets.length === 0 ? (
                  <p className="text-xs text-[#667068]">No inquiries submitted yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {tickets.map((t) => (
                      <div
                        key={t.id}
                        className="p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/10 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#183a2b]">{t.subject}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              t.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <p className="text-[#667068] line-clamp-2">{t.message}</p>
                        <div className="text-[10px] text-[#667068] flex items-center gap-1 pt-1">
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
