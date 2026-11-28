'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Adventure } from '@/types';
import {
  X,
  Calendar,
  Users,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles
} from 'lucide-react';

interface BookingModalProps {
  adventure: Adventure | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

export default function BookingModal({
  adventure,
  isOpen,
  onClose,
  currentUser
}: BookingModalProps) {
  const router = useRouter();

  const [date, setDate] = useState('');
  const [participantCount, setParticipantCount] = useState(1);
  const [participantNames, setParticipantNames] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen || !adventure) return null;

  const pricePerPax = adventure.price || 0;
  const totalPrice = pricePerPax * participantCount;

  const handleParticipantChange = (count: number) => {
    const validCount = Math.max(1, Math.min(count, adventure.maxParticipants || 15));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!date) {
      setError('Please pick your desired departure date.');
      return;
    }

    setLoading(true);

    const userId = currentUser?.id || 'guest-user';
    const mainName = currentUser?.name || 'Explorer';

    const cleanedNames = participantNames.map((name, i) =>
      name.trim() !== '' ? name.trim() : i === 0 ? mainName : `Traveler ${i + 1}`
    );

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          adventureId: adventure.id,
          adventureTitle: adventure.title,
          participantNames: cleanedNames,
          participantCount,
          date,
          price: totalPrice
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to confirm booking at this moment.');
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
        router.push('/my-bookings');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Something went wrong while securing your spot.');
    } finally {
      setLoading(false);
    }
  };

  // Min date for booking: tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#f4f0e6] rounded-[28px] overflow-hidden shadow-2xl border border-white/60 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="relative bg-[#183a2b] text-white p-6 sm:p-7 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#d7dfc8] text-[10px] font-bold uppercase tracking-wider border border-white/15">
                  Reserve Expedition
                </span>
                <span className="text-white/60 text-xs">·</span>
                <span className="text-white/80 text-xs flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#d7dfc8]" />
                  {adventure.location}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-white">
                {adventure.title}
              </h2>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/80 pt-3 border-t border-white/10">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#d7dfc8]" />
              {Math.round(adventure.duration / 60)}h trek duration ({adventure.difficulty})
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#d7dfc8]" />
              Up to {adventure.maxParticipants} travelers per departure
            </span>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 sm:p-8 space-y-6 flex-1">
          {success && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-100 text-emerald-900 border border-emerald-300">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-sm">Your adventure is reserved!</p>
                <p className="text-xs text-emerald-800">
                  Redirecting to My Bookings so you can review your trip details...
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Schedule & Participants */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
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
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10 appearance-none"
                >
                  {Array.from(
                    { length: Math.min(10, adventure.maxParticipants || 15) },
                    (_, i) => i + 1
                  ).map((num) => (
                    <option key={num} value={num}>
                      {num} {num === 1 ? 'Traveler (Solo trip)' : 'Travelers (Group trip)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Participant Names input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b]">
                Participant Names
              </label>
              <span className="text-[11px] text-[#667068]">For safety manifests and trail permits</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {participantNames.map((pName, idx) => (
                <div key={idx} className="relative">
                  <input
                    type="text"
                    value={pName}
                    placeholder={
                      idx === 0
                        ? currentUser?.name
                          ? `${currentUser.name} (Lead Explorer)`
                          : 'Lead Explorer Name'
                        : `Companion ${idx + 1} Name`
                    }
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-white border border-[#183a2b]/20 text-xs text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Inclusions summary pill */}
          <div className="p-4 rounded-2xl bg-white/70 border border-[#183a2b]/10 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#183a2b] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#c56a43]" />
              What's Included in Your Expedition
            </div>
            <ul className="text-xs text-[#667068] grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-5 list-disc">
              <li>Environmental, trail, and entry permits</li>
              <li>Accredited local guide & trek coordinator</li>
              <li>First aid emergency kit & trail orientation</li>
              <li>Digital certificate of completion & community fund share</li>
            </ul>
          </div>

          {/* Pricing calculation summary */}
          <div className="p-4 rounded-2xl bg-[#183a2b]/5 border border-[#183a2b]/15 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#667068] font-medium">Total Investment</p>
              <p className="text-[11px] text-[#667068]">
                ₱{pricePerPax.toLocaleString()} × {participantCount} traveler{participantCount > 1 ? 's' : ''}
              </p>
            </div>
            <div className="text-right">
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
                ₱{totalPrice.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#183a2b]/10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-2.5 rounded-full text-xs font-bold text-[#667068] hover:bg-black/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || success}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold hover:bg-[#204937] transition-all shadow-md disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Securing your spot...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#d7dfc8]" />
                  <span>Confirm Booking (₱{totalPrice.toLocaleString()})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
