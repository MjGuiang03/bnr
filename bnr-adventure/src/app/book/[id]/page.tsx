'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Users,
  Mountain,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { getAdventureById } from '@/lib/db';
import { Adventure } from '@/types';

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loadingAdventure, setLoadingAdventure] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [date, setDate] = useState('');
  const [participantCount, setParticipantCount] = useState(1);
  const [participantNames, setParticipantNames] = useState<string[]>(['']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const adventureId = params?.id as string;

  useEffect(() => {
    // Sync current user
    const userStr = localStorage.getItem('bnr-current-user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setCurrentUser(u);
      } catch (e) {}
    }

    if (adventureId) {
      getAdventureById(adventureId)
        .then((adv) => {
          if (adv) setAdventure(adv);
        })
        .finally(() => setLoadingAdventure(false));
    }
  }, [adventureId]);

  const pricePerPax = adventure?.price || 0;
  const totalPrice = pricePerPax * participantCount;

  const handleParticipantChange = (count: number) => {
    const validCount = Math.max(1, Math.min(count, adventure?.maxParticipants || 15));
    setParticipantCount(validCount);

    const newNames = [...participantNames];
    if (validCount > newNames.length) {
      for (let i = newNames.length; i < validCount; i++) {
        newNames.push('');
      }
    } else {
      newNames.splice(validCount);
    }
    setParticipantNames(newNames);
  };

  const handleNameChange = (index: number, val: string) => {
    const updated = [...participantNames];
    updated[index] = val;
    setParticipantNames(updated);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      setError('Please log in or sign up before reserving your slot.');
      return;
    }

    if (!date) {
      setError('Please select your preferred departure date.');
      return;
    }

    setLoading(true);

    const userId = currentUser.id;
    const mainName = currentUser.name || 'Explorer';

    const cleanedNames = participantNames.map((name, i) =>
      name.trim() !== '' ? name.trim() : i === 0 ? mainName : `Traveler ${i + 1}`
    );

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          adventureId,
          adventureTitle: adventure?.title || 'Mountain Adventure',
          participantNames: cleanedNames,
          participantCount,
          date,
          price: totalPrice
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process booking.');

      setSuccess(true);
      setTimeout(() => {
        router.push('/my-bookings');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'An error occurred while booking');
    } finally {
      setLoading(false);
    }
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  if (loadingAdventure) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
        <div className="text-center">
          <Mountain className="w-10 h-10 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-sm font-semibold text-[#183a2b]">Loading expedition details...</p>
        </div>
      </div>
    );
  }

  if (!adventure) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#183a2b]/15 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#c56a43]/10 text-[#c56a43] flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#183a2b] mb-2">Expedition Not Found</h2>
          <p className="text-sm text-[#667068] mb-6">The adventure you requested is unavailable, expired, or has ended.</p>
          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Discover Available Trails
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e]">
      {/* Page header */}
      <div className="bg-[#183a2b] text-white py-12 px-4 border-b border-white/10">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#d7dfc8] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Reserve Your Spot
          </div>
          <h1 className="font-display font-medium text-3xl sm:text-5xl text-white tracking-tight">
            Book Adventure
          </h1>
          <p className="text-xs sm:text-sm text-white/70 mt-2">
            Select your dates and secure your trail slots with local coordinators.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-6">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#183a2b]/70 hover:text-[#183a2b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <div className="grid md:grid-cols-12 gap-8 items-start">
          {/* Adventure preview */}
          <div className="md:col-span-5 bg-white rounded-3xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
            <div className="relative aspect-video w-full bg-gray-100">
              <img
                src={
                  adventure?.imageUrl ||
                  'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=800'
                }
                alt={adventure?.title || 'Adventure'}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3">
                <span className="px-2.5 py-1 rounded-full bg-[#183a2b]/80 backdrop-blur-md text-[#d7dfc8] text-[10px] font-bold uppercase tracking-wider">
                  {adventure?.difficulty || 'Moderate'}
                </span>
              </div>
            </div>

            <div className="p-6">
              <h2 className="font-display font-semibold text-xl text-[#183a2b] leading-tight">
                {adventure?.title || 'Mountain Hiking Adventure'}
              </h2>

              <div className="mt-3 flex items-center justify-between border-b border-[#183a2b]/10 pb-4">
                <span className="text-xs text-[#667068]">Price per traveler</span>
                <span className="font-display text-xl font-bold text-[#183a2b]">
                  ₱{adventure?.price?.toLocaleString() || '0'}
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs text-[#667068]">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#c56a43]" />
                  <span>{adventure?.location || 'Philippines'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#183a2b]/60" />
                  <span>{Math.round((adventure?.duration || 0) / 60)} hours trail duration</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#183a2b]/60" />
                  <span>Max {adventure?.maxParticipants || 15} participants per departure</span>
                </div>
              </div>

              <div className="mt-5 p-3.5 rounded-2xl bg-[#f4f0e6] text-xs text-[#183a2b]/80 space-y-1">
                <p className="font-bold text-[11px] uppercase tracking-wider text-[#c56a43]">
                  Included in this booking:
                </p>
                <p>DENR permits, local guide coordinator, and essential trail safety gear.</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="md:col-span-7 bg-white rounded-3xl border border-[#183a2b]/10 shadow-sm p-6 sm:p-8">
            <h3 className="font-display font-semibold text-lg text-[#183a2b] mb-1">
              Traveler Information
            </h3>
            <p className="text-xs text-[#667068] mb-5">
              Please enter your preferred departure date and traveler names.
            </p>

            {!currentUser && (
              <div className="mb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>You need to be signed in to confirm this reservation.</span>
                </div>
                <Link
                  href={`/login?redirect=/book/${adventureId}`}
                  className="font-bold underline text-[#183a2b] hover:text-[#204937] shrink-0"
                >
                  Log In to Continue →
                </Link>
              </div>
            )}

            {success && (
              <div className="mb-5 flex items-center gap-3 p-4 rounded-2xl bg-emerald-100 text-emerald-900 border border-emerald-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold text-sm">Booking successfully confirmed!</p>
                  <p className="text-xs text-emerald-800">
                    Taking you to your My Bookings dashboard to view details...
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-5 flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Departure Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    min={minDate}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Number of Travelers
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={participantCount}
                    onChange={(e) => handleParticipantChange(parseInt(e.target.value) || 1)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10 appearance-none"
                  >
                    {Array.from(
                      { length: Math.min(10, adventure?.maxParticipants || 15) },
                      (_, i) => i + 1
                    ).map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'Traveler (Solo)' : 'Travelers (Group)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b]">
                  Participant Names
                </label>
                <div className="space-y-2">
                  {participantNames.map((pName, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={pName}
                      placeholder={
                        idx === 0
                          ? currentUser?.name
                            ? `${currentUser.name} (Lead)`
                            : 'Lead Explorer Name'
                          : `Companion ${idx + 1} Name`
                      }
                      onChange={(e) => handleNameChange(idx, e.target.value)}
                      className="w-full px-4 py-2 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                    />
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
              <div className="mt-4 p-4 rounded-2xl bg-[#183a2b]/5 border border-[#183a2b]/15 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#667068] font-medium">Total Amount</p>
                  <p className="text-[11px] text-[#667068]">
                    ₱{pricePerPax.toLocaleString()} × {participantCount} traveler{participantCount > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-display text-2xl font-bold text-[#183a2b]">
                    ₱{totalPrice.toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || success}
                className="w-full mt-4 flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#183a2b] text-white text-xs font-bold hover:bg-[#204937] transition-all shadow-md disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing reservation...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#d7dfc8]" />
                    <span>Confirm Reservation (₱{totalPrice.toLocaleString()})</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
