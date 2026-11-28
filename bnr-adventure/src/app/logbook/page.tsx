'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import {
  Award,
  Star,
  Mountain,
  Calendar,
  Plus,
  CheckCircle2,
  Printer,
  Sparkles,
  Compass,
  X,
  MessageSquare,
} from 'lucide-react';
import { getAllReviews, createReview, getAllAdventures, getBookingsByUser } from '@/lib/db';
import { Review, Adventure, Booking } from '@/types';

export default function SummitLogbookPage() {
  const { currentUser, loading: authLoading, logout } = useAppAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [userBookings, setUserBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // New log/review modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAdventureId, setSelectedAdventureId] = useState('');
  const [summitDate, setSummitDate] = useState(new Date().toISOString().split('T')[0]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Certificate preview modal
  const [certificateReview, setCertificateReview] = useState<Review | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [revs, advs, bks] = await Promise.all([
        getAllReviews(),
        getAllAdventures(false),
        currentUser ? getBookingsByUser(currentUser.id) : Promise.resolve([]),
      ]);
      setReviews(revs);
      setAdventures(advs);
      setUserBookings(bks);
      if (advs.length > 0 && !selectedAdventureId) {
        setSelectedAdventureId(advs[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && currentUser) {
      loadData();
    }
  }, [authLoading, currentUser]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedAdventureId || !comment.trim()) return;

    setSubmitting(true);
    try {
      const adv = adventures.find((a) => a.id === selectedAdventureId);
      await createReview({
        adventureId: selectedAdventureId,
        adventureTitle: adv?.title || 'Expedition Trail',
        userId: currentUser.id,
        userName: currentUser.name,
        rating,
        comment: comment.trim(),
        summitDate,
      });

      setComment('');
      setRating(5);
      setIsModalOpen(false);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const myReviews = reviews.filter((r) => r.userId === currentUser?.id);
  const confirmedTrips = userBookings.filter((b) => b.status === 'confirmed').length;
  const totalSummits = Math.max(myReviews.length, confirmedTrips);

  const badges = [
    {
      title: 'First Summit',
      desc: 'Logged at least 1 trail ascent',
      unlocked: totalSummits >= 1,
      icon: Mountain,
    },
    {
      title: 'Community Voice',
      desc: 'Shared a trail & guide review',
      unlocked: myReviews.length >= 1,
      icon: MessageSquare,
    },
    {
      title: 'Trail Veteran',
      desc: 'Completed 3 or more expeditions',
      unlocked: totalSummits >= 3,
      icon: Award,
    },
  ];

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
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                Ascents &amp; Community Reviews
              </p>
              <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
                Summit Logbook
              </h1>
              <p className="text-xs text-[#667068] mt-1">
                Record your completed climbs, download digital ascent certificates, and share honest trail reviews.
              </p>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm self-start sm:self-auto"
            >
              <Plus className="w-4 h-4 text-[#d7dfc8]" />
              Log Ascent &amp; Review
            </button>
          </div>

          {/* Explorer Stats + Badges */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-[#183a2b] text-white rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#d7dfc8]/80">
                  Explorer Standing
                </span>
                <div className="font-display text-4xl font-bold mt-2">{totalSummits}</div>
                <p className="text-xs text-white/75 mt-1">
                  Expeditions logged &amp; verified
                </p>
              </div>
              <div className="pt-4 mt-6 border-t border-white/15 flex items-center justify-between text-xs">
                <span className="text-white/70">Reviews Published:</span>
                <span className="font-bold text-[#d7dfc8]">{myReviews.length}</span>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-[#183a2b]/10 p-6 shadow-sm">
              <h2 className="font-display text-base font-bold text-[#183a2b] mb-4">
                Explorer Milestones
              </h2>
              <div className="grid sm:grid-cols-3 gap-3">
                {badges.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.title}
                      className={`p-4 rounded-2xl border transition-all ${
                        b.unlocked
                          ? 'bg-[#f4f0e6]/70 border-[#183a2b]/20'
                          : 'bg-gray-50 border-gray-200 opacity-60'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                          b.unlocked ? 'bg-[#183a2b] text-[#d7dfc8]' : 'bg-gray-200 text-gray-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="font-bold text-xs text-[#183a2b] flex items-center gap-1">
                        {b.title}
                        {b.unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                      </div>
                      <p className="text-[11px] text-[#667068] mt-1">{b.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Community & Personal Reviews Feed */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#183a2b]">
              Trail Reports &amp; Reviews ({reviews.length})
            </h2>

            {loading ? (
              <div className="py-16 text-center text-xs text-[#667068]">Loading summit logbook...</div>
            ) : reviews.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-12 text-center">
                <Compass className="w-10 h-10 text-[#183a2b]/30 mx-auto mb-3" />
                <p className="text-sm font-bold text-[#183a2b]">No trail logs yet</p>
                <p className="text-xs text-[#667068] mt-1">Be the first to log your summit experience!</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43]">
                          {rev.adventureTitle}
                        </span>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-[#183a2b]/85 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#183a2b]/10 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#183a2b] block">{rev.userName}</span>
                        <span className="text-[10px] text-[#667068] flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Ascent: {rev.summitDate}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setCertificateReview(rev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#d7dfc8] text-[#183a2b] text-[11px] font-bold uppercase tracking-wider transition-colors"
                      >
                        <Award className="w-3.5 h-3.5" /> Certificate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ── LOG ASCENT MODAL ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block">
                  Summit Entry
                </span>
                <h3 className="text-xl font-display font-bold text-[#183a2b]">
                  Log Ascent &amp; Trail Review
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Expedition Trail *
                </label>
                <select
                  required
                  value={selectedAdventureId}
                  onChange={(e) => setSelectedAdventureId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white font-semibold text-[#183a2b]"
                >
                  {adventures.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.location})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Summit Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={summitDate}
                    onChange={(e) => setSummitDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#183a2b]/20 bg-white font-semibold text-[#183a2b]"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Trail Rating
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-2xl border border-[#183a2b]/20 bg-white font-semibold text-[#183a2b]"
                  >
                    <option value={5}>5 Stars — Outstanding</option>
                    <option value={4}>4 Stars — Great Trail</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Challenging</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Trail Notes &amp; Coordinator Feedback *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Share trail conditions, weather, and your experience with the guide..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full p-3.5 rounded-2xl border border-[#183a2b]/20 bg-white text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#183a2b]/20 font-bold text-[#183a2b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider"
                >
                  {submitting ? 'Publishing...' : 'Publish Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── CERTIFICATE OF ASCENT MODAL ── */}
      {certificateReview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCertificateReview(null)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border-4 border-[#183a2b] p-8 sm:p-10 max-w-xl w-full shadow-2xl text-center space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setCertificateReview(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b] print:hidden"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-full bg-[#183a2b] text-[#d7dfc8] flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#c56a43]">
                Biyahe Ni Ray Official Record
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b] mt-1">
                Certificate of Ascent
              </h3>
            </div>

            <p className="text-xs text-[#667068]">This certifies that explorer</p>
            <div className="font-display text-2xl font-bold text-[#183a2b] border-b border-[#183a2b]/20 pb-2 max-w-xs mx-auto">
              {certificateReview.userName}
            </div>

            <p className="text-xs text-[#183a2b]/80 leading-relaxed max-w-md mx-auto">
              has successfully completed the{' '}
              <strong className="text-[#183a2b]">{certificateReview.adventureTitle}</strong>{' '}
              expedition on <strong className="text-[#183a2b]">{certificateReview.summitDate}</strong>{' '}
              in full accordance with Leave-No-Trace principles.
            </p>

            <div className="pt-4 flex justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#10271c]"
              >
                <Printer className="w-4 h-4" /> Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
