'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import {
  Bookmark,
  Heart,
  Compass,
  MapPin,
  Clock,
  Users,
  ArrowRight,
  Trash2,
  Mountain,
} from 'lucide-react';
import { getAllAdventures, getSavedAdventureIds, toggleSavedAdventure } from '@/lib/db';
import { Adventure } from '@/types';

export default function SavedExpeditionsPage() {
  const { currentUser, loading: authLoading, logout } = useAppAuth();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && currentUser) {
      Promise.all([getAllAdventures(true), getSavedAdventureIds(currentUser.id)])
        .then(([advs, ids]) => {
          setAdventures(advs);
          setSavedIds(ids);
        })
        .finally(() => setLoading(false));
    }
  }, [authLoading, currentUser]);

  const handleRemove = async (adventureId: string) => {
    if (!currentUser) return;
    const updated = await toggleSavedAdventure(currentUser.id, adventureId);
    setSavedIds(updated);
  };

  const savedAdventures = adventures.filter((a) => savedIds.includes(a.id));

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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                Explorer Bucket List
              </p>
              <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
                Saved Expeditions
              </h1>
              <p className="text-xs text-[#667068] mt-1">
                Bookmark mountain summits, coastal drives, and caves you plan to join on upcoming weekends.
              </p>
            </div>

            <Link
              href="/adventures"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm self-start sm:self-auto"
            >
              <Compass className="w-4 h-4 text-[#d7dfc8]" />
              Browse All Trails
            </Link>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs font-semibold text-[#667068]">
              Loading your saved bucket list...
            </div>
          ) : savedAdventures.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-16 text-center shadow-sm max-w-xl mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#183a2b]/8 flex items-center justify-center mx-auto mb-4">
                <Bookmark className="w-7 h-7 text-[#183a2b]/40" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#183a2b] mb-2">
                Your trail bucket list is empty
              </h3>
              <p className="text-xs text-[#667068] leading-relaxed mb-6">
                Tap the heart icon on any expedition card while browsing to save trails here for future trip planning.
              </p>
              <Link
                href="/adventures"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#10271c] transition-colors"
              >
                <Mountain className="w-4 h-4 text-[#d7dfc8]" />
                Explore Open Trails
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedAdventures.map((adv) => (
                <div
                  key={adv.id}
                  className="bg-white rounded-[28px] border border-[#183a2b]/10 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 bg-[#183a2b]/10 overflow-hidden">
                      <img
                        src={adv.imageUrl}
                        alt={adv.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemove(adv.id)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-rose-50 text-rose-600 shadow-sm transition-colors"
                        title="Remove from saved"
                      >
                        <Heart className="w-4 h-4 fill-rose-600" />
                      </button>
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#183a2b]/85 text-[#d7dfc8] text-[10px] font-bold uppercase tracking-wider">
                        {adv.category}
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#f4f0e6] text-[#183a2b] font-bold text-[10px] uppercase tracking-wider">
                          {adv.difficulty}
                        </span>
                        <span className="text-[#667068] flex items-center gap-1 truncate max-w-[150px]">
                          <MapPin className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                          {adv.location}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#183a2b] leading-snug">
                        {adv.title}
                      </h3>

                      <div className="flex items-center gap-4 text-xs text-[#667068]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {Math.round(adv.duration / 60)} hrs
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          Max {adv.maxParticipants} pax
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-4 border-t border-[#183a2b]/10 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#667068] block">
                        Rate
                      </span>
                      <span className="font-display font-bold text-lg text-[#183a2b]">
                        ₱{adv.price.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRemove(adv.id)}
                        className="p-2 rounded-full border border-[#183a2b]/15 text-[#667068] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/book/${adv.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        Book Now <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
