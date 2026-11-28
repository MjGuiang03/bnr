'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Calendar,
  Users,
  Mountain,
  ArrowLeft,
  Printer,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Luggage,
  PhoneCall
} from 'lucide-react';
import { Booking, Adventure } from '@/types';
import { getAdventureById, getBookingById } from '@/lib/db';

export default function SingleBookingDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?redirect=/bookings/${params.id}`);
      return;
    }

    if (!params?.id) return;

    // Load booking directly or from API
    getBookingById(params.id)
      .then(async (b) => {
        if (!b) {
          // Fallback to fetch from API
          const res = await fetch(`/api/bookings/${params.id}`);
          if (res.ok) {
            const data = await res.json();
            return data as Booking;
          }
          return null;
        }
        return b;
      })
      .then(async (b) => {
        if (!b) {
          setError('Booking record not found.');
          setLoading(false);
          return;
        }
        setBooking(b);
        if (b.adventureId) {
          const adv = await getAdventureById(b.adventureId);
          if (adv) setAdventure(adv);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to load booking details.');
        setLoading(false);
      });
  }, [params.id, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4">
        <div className="text-center">
          <Mountain className="w-10 h-10 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-sm font-semibold text-[#183a2b] font-manrope">Retrieving reservation voucher...</p>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#183a2b]/15 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#c56a43]/10 text-[#c56a43] flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#183a2b] mb-2">Reservation Not Found</h2>
          <p className="text-xs sm:text-sm text-[#667068] mb-6">
            We could not locate this booking voucher. It may have expired or belongs to another explorer account.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/my-bookings"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to My Bookings
            </Link>
            <Link
              href="/home"
              className="inline-flex items-center justify-center text-xs font-bold uppercase tracking-wider text-[#183a2b]/70 hover:text-[#183a2b] py-2"
            >
              Back to Explorer Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isConfirmed = booking.status === 'confirmed';
  const isPending = booking.status === 'pending';
  const formattedDate = new Date(booking.date).toLocaleDateString('en-PH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Navigation Actions */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/my-bookings"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#183a2b]/80 hover:text-[#183a2b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Bookings
          </Link>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#183a2b]/15 text-xs font-bold uppercase tracking-wider text-[#183a2b] hover:bg-[#183a2b]/5 shadow-sm transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Voucher
          </button>
        </div>

        {/* Official Reservation Voucher Card */}
        <div className="bg-white rounded-[32px] border border-[#183a2b]/15 shadow-xl overflow-hidden print:shadow-none print:border-none">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#183a2b] to-[#10271c] text-white p-6 sm:p-8 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d7dfc8] mb-2">
                  <Sparkles className="w-3 h-3 text-[#d7dfc8]" />
                  Official Expedition Voucher
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-white">
                  {booking.adventureTitle}
                </h1>
                <p className="text-xs text-white/70 font-manrope mt-1">
                  Voucher Reference: <span className="font-mono text-[#d7dfc8] uppercase">{booking.id}</span>
                </p>
              </div>

              {/* Status Badge */}
              <div className="shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-manrope font-bold uppercase tracking-wider ${
                    isConfirmed
                      ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                      : isPending
                      ? 'bg-amber-500/20 border border-amber-400 text-amber-300'
                      : 'bg-rose-500/20 border border-rose-400 text-rose-300'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isConfirmed ? 'bg-emerald-400' : isPending ? 'bg-amber-400' : 'bg-rose-400'}`} />
                  {booking.status}
                </span>
              </div>
            </div>
          </div>

          {/* Details Body */}
          <div className="p-6 sm:p-8 space-y-8 font-manrope">
            {/* Quick Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-[#183a2b]/10">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">Scheduled Date</div>
                <div className="font-display text-base font-semibold text-[#183a2b] mt-1 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#c56a43] shrink-0" />
                  <span className="truncate">{formattedDate}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">Traveler Count</div>
                <div className="font-display text-base font-semibold text-[#183a2b] mt-1 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#c56a43] shrink-0" />
                  <span>{booking.participantCount} Explorer{booking.participantCount > 1 ? 's' : ''}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">Total Investment</div>
                <div className="font-display text-base font-bold text-[#183a2b] mt-1">
                  ₱{booking.price ? booking.price.toLocaleString() : '2,500'}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">Coordination</div>
                <div className="font-display text-base font-semibold text-emerald-800 mt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>BNR Trail Certified</span>
                </div>
              </div>
            </div>

            {/* Payment & Deposit Status Banner */}
            {booking.status !== 'cancelled' && (
              <div className="p-5 rounded-2xl border border-[#183a2b]/15 bg-[#faf8f5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43]">
                      Payment &amp; Deposit
                    </span>
                    {booking.paymentStatus === 'payment_submitted' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        Slip Under Review
                      </span>
                    ) : booking.paymentStatus === 'verified' || booking.status === 'confirmed' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Deposit Verified
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                        Pending Deposit
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#183a2b]/80">
                    {booking.paymentStatus === 'payment_submitted'
                      ? 'We received your deposit slip and reference number. Our organizers are verifying with the bank.'
                      : booking.paymentStatus === 'verified' || booking.status === 'confirmed'
                      ? 'Your reservation payment is confirmed. All permits and slots are secured.'
                      : 'Slots are held temporarily. Submit your 50% deposit or full payment via GCash/Maya to secure permits.'}
                  </p>
                </div>

                <Link
                  href={`/bookings/${params.id}/payment`}
                  className="shrink-0 py-2.5 px-5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#d7dfc8]" />
                  {booking.paymentStatus === 'payment_submitted' ? 'Update Deposit Slip' : 'Pay / Upload Deposit Slip'}
                </Link>
              </div>
            )}

            {/* Expedition Preparation & Safety Waiver Banner */}
            <div className="p-5 rounded-2xl border border-[#183a2b]/15 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43]">
                    Trail Readiness &amp; Safety
                  </span>
                  {booking.waiverSigned ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Waiver Signed
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      Action Required: Sign Waiver
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#183a2b]/80">
                  Review your mandatory gear checklist, jump-off assembly times, transit directions, and sign your digital DENR safety waiver.
                </p>
              </div>

              <Link
                href={`/bookings/${params.id}/prep`}
                className="shrink-0 py-2.5 px-5 rounded-full bg-white border border-[#183a2b]/25 hover:bg-[#183a2b]/5 text-[#183a2b] text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-2"
              >
                <Luggage className="w-3.5 h-3.5 text-[#183a2b]" />
                Trip Preparation &amp; Waiver
              </Link>
            </div>

            {/* Travelers Manifest */}
            <div>
              <h3 className="font-display text-lg font-semibold text-[#183a2b] mb-3">
                Registered Joiner Manifest
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {booking.participantNames && booking.participantNames.length > 0 ? (
                  booking.participantNames.map((name, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#f4f0e6]/50 border border-[#183a2b]/10"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#183a2b] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {idx + 1}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-[#183a2b] truncate">{name}</div>
                        <div className="text-[10px] text-[#667068] uppercase tracking-wider">
                          {idx === 0 ? 'Lead Explorer' : 'Companion'}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#667068]">No companion names recorded.</p>
                )}
              </div>
            </div>

            {/* Adventure Trail Information (if loaded) */}
            {adventure && (
              <div className="p-6 rounded-3xl bg-[#f4f0e6]/40 border border-[#183a2b]/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#c56a43]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#183a2b]">
                      Trail Location: {adventure.location || 'Philippines'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#183a2b]/10 text-[#183a2b]">
                    {adventure.difficulty} Grade
                  </span>
                </div>

                {adventure.includes && adventure.includes.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#667068] mb-2">
                      Package Inclusions Arranged:
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2 text-xs text-[#1b241e]">
                      {adventure.includes.map((inc, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#183a2b] shrink-0" />
                          <span>{inc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Base Camp Coordinator Notice */}
            <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50/70 text-amber-900 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
                <PhoneCall className="w-4 h-4 text-amber-700" />
                <span>Base Camp Coordinator Support</span>
              </div>
              <p className="text-amber-800 leading-relaxed">
                Your local trail coordinator will contact you via SMS / WhatsApp 48 hours prior to departure regarding meet-up points, exact jump-off timing, and weather advisories. Please keep your registered contact lines active.
              </p>
            </div>
          </div>

          {/* Card Footer */}
          <div className="bg-[#f4f0e6]/60 border-t border-[#183a2b]/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667068]">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-[#183a2b]" />
              <span className="font-display font-medium text-[#183a2b]">Biyahe Ni Ray — Travel &amp; Tours</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/adventures"
                className="font-bold text-[#183a2b] hover:underline"
              >
                Browse Other Trails
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
