'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAllAdventures } from '@/lib/db';
import { initializeSampleData } from '@/lib/initialData';
import { Adventure } from '@/types';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import BookingModal from '@/components/BookingModal';
import { Mountain, Search, MapPin, Shield, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loadingAdventures, setLoadingAdventures] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedAdventureForBooking, setSelectedAdventureForBooking] = useState<Adventure | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  useEffect(() => {
    initializeSampleData()
      .then(() => getAllAdventures(true))
      .then((data) => { setAdventures(data); setLoadingAdventures(false); })
      .catch(() => setLoadingAdventures(false));
  }, []);

  const categories = ['All', ...Array.from(new Set(adventures.map((a) => a.category).filter(Boolean)))];
  const filtered = adventures.filter((adv) => {
    const matchCat = selectedCategory === 'All' || adv.category === selectedCategory;
    const matchSearch = !searchTerm
      || adv.title.toLowerCase().includes(searchTerm.toLowerCase())
      || adv.location.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return (
    <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
      <div className="text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-[#183a2b] mx-auto mb-3 animate-pulse">
          <Mountain className="w-6 h-6 text-[#d7dfc8]" />
        </div>
        <p className="text-sm font-semibold text-[#183a2b]">Loading...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f0e6] flex flex-col">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
      />

      <div className="flex flex-1">
        <AppSidebar
          currentUser={currentUser}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={logout}
        />

        <div className="flex-1 min-w-0">
          <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

            {/* Admin Switcher Notice */}
            {currentUser?.role === 'ADMIN' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-[#183a2b] shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#183a2b]">Administrator Session Active</h3>
                    <p className="text-[11px] sm:text-xs text-[#667068] mt-0.5">
                      You are in Explorer preview mode. Access your management dashboard, bookings, routes, and coordinator tools in the Admin Control Panel.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#183a2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#285740] shrink-0 self-start sm:self-auto shadow-sm"
                >
                  <span>Open Admin Portal</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#d7dfc8]" />
                </Link>
              </div>
            )}

            {/* Greeting */}
            <section className="bg-gradient-to-br from-[#183a2b] to-[#10271c] rounded-[28px] p-6 sm:p-10 text-white shadow-[0_20px_50px_rgba(24,58,43,0.18)] relative overflow-hidden">
              <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight leading-tight">
                  Welcome back, {currentUser?.name || 'Explorer'}!
                </h1>
                <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
                  Where would you like to wander this week? Pick an open trail and join fellow adventurers on the path.
                </p>
              </div>
            </section>

            {/* Adventure List — Unified Cohesive Container */}
            <section className="rounded-[28px] border border-[#183a2b]/10 bg-[#faf8f5] p-5 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#183a2b]/10 mb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">Available Trails</p>
                  <h2 className="font-display text-2xl sm:text-4xl font-medium text-[#183a2b] tracking-tight mt-1">
                    Adventure List
                  </h2>
                </div>
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search mountains, trails, or destinations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#183a2b]/20 text-xs text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10 shadow-sm"
                  />
                </div>
              </div>

              {/* Category Tabs */}
              <div className="flex flex-wrap gap-2 mb-6">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all ${
                      selectedCategory === cat
                        ? 'bg-[#183a2b] text-white shadow-md'
                        : 'bg-white text-[#183a2b] border border-[#183a2b]/15 hover:bg-white/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {loadingAdventures ? (
                <div className="py-20 text-center text-sm text-[#667068]">Finding available trails...</div>
              ) : filtered.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filtered.map((adv) => (
                    <article
                      key={adv.id}
                      className="group relative min-h-[480px] overflow-hidden rounded-[26px] border border-white/60 text-white shadow-[0_20px_50px_rgba(24,58,43,0.12)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_25px_60px_rgba(24,58,43,0.22)] flex flex-col justify-end"
                    >
                      <img
                        src={adv.imageUrl || 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200'}
                        alt={adv.title}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0d2418]/95 via-[#0d2418]/35 to-transparent" />
                      <div className="relative z-10 p-6 sm:p-7">
                        <div className="flex justify-between items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/80">
                          <span className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                            <MapPin className="w-3 h-3 text-[#d7dfc8]" /> {adv.location}
                          </span>
                          <span className="bg-[#183a2b]/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                            {Math.round(adv.duration / 60)}h · {adv.difficulty}
                          </span>
                        </div>
                        <h3 className="font-display mt-3 text-2xl font-medium tracking-tight leading-tight">{adv.title}</h3>
                        <p className="mt-2 text-xs text-white/75 line-clamp-2 leading-relaxed">{adv.description}</p>
                        <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-[#d7dfc8]/80 block">Price</span>
                            <span className="font-display text-xl font-bold">₱{adv.price.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAdventureForBooking(adv);
                                setIsBookingModalOpen(true);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#d7dfc8] px-4 text-xs font-bold text-[#183a2b] hover:bg-white hover:scale-105 transition-all shadow-sm"
                            >
                              Book now ↗
                            </button>
                            <Link href={`/adventures/${adv.id}`} className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-white/10 px-3.5 text-xs font-bold backdrop-blur-md hover:bg-white/20 transition-colors">
                              Details
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center bg-white rounded-2xl border border-gray-200">
                  <p className="text-sm font-semibold text-[#183a2b]">No expeditions match your search.</p>
                  <button onClick={() => { setSearchTerm(''); setSelectedCategory('All'); }} className="mt-3 text-xs font-bold text-[#c56a43] hover:underline">Reset filters</button>
                </div>
              )}
            </section>
          </main>

          <footer className="bg-[#14251c] py-6 text-white border-t border-white/10 mt-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 text-xs text-white/50">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rotate-45 bg-[#d7dfc8]"></span>
                <span>Biyahe ni Ray</span>
              </div>
              <Link href={`/my-bookings`} className="hover:text-white transition-colors">My Bookings</Link>
            </div>
          </footer>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        adventure={selectedAdventureForBooking}
        isOpen={isBookingModalOpen}
        onClose={() => {
          setIsBookingModalOpen(false);
          setSelectedAdventureForBooking(null);
        }}
        currentUser={currentUser}
      />
    </div>
  );
}
