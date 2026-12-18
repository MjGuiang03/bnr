'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAllAdventures, getAllDepartureBatches } from '@/frontend/data/client';
import { initializeSampleData } from '@/shared/localStore/demoSeed';
import { Adventure, DepartureBatch } from '@/shared/types';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import CardRow from '@/frontend/components/adventures/CardRow';
import CardCover from '@/frontend/components/adventures/CardCover';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import { Mountain, Search, MapPin, Shield, ArrowRight, CalendarDays } from 'lucide-react';

export default function HomePage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loadingAdventures, setLoadingAdventures] = useState(true);
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    initializeSampleData()
      .then(() => getAllAdventures(true))
      .then((data) => { setAdventures(data); setLoadingAdventures(false); })
      .catch(() => setLoadingAdventures(false));
  }, []);

  // Fixed row order; any other category follows alphabetically.
  const CATEGORY_ORDER = ['Hiking', 'Community', 'Caving'];
  const byCategoryOrder = (x: string, y: string) => {
    const ix = CATEGORY_ORDER.indexOf(x), iy = CATEGORY_ORDER.indexOf(y);
    if (ix !== -1 || iy !== -1) return (ix === -1 ? 99 : ix) - (iy === -1 ? 99 : iy);
    return x.localeCompare(y);
  };
  const categories = ['All', ...Array.from(new Set(adventures.map((a) => a.category).filter(Boolean))).sort(byCategoryOrder)];
  // If the selected category no longer has trips (e.g. admin removed them), fall back to All.
  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) setSelectedCategory('All');
  }, [categories.join('|'), selectedCategory]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    getAllDepartureBatches().then(setBatches).catch(() => setBatches([]));
  }, []);

  // Upcoming bookable departures per adventure, soonest first.
  const today = new Date().toISOString().slice(0, 10);
  const datesFor = (advId: string) =>
    batches
      .filter((b) => b.adventureId === advId && b.departureDate >= today && (b.status === 'open' || b.status === 'almost_full'))
      .sort((x, y) => x.departureDate.localeCompare(y.departureDate));
  const shortDate = (iso: string) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const filtered = adventures.filter((adv) => {
    const matchCat = selectedCategory === 'All' || adv.category === selectedCategory;
    const matchSearch = !searchTerm
      || adv.title.toLowerCase().includes(searchTerm.toLowerCase())
      || adv.location.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return (
    <div className="min-h-screen bg-sand flex items-center justify-center">
      <div className="text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-forest mx-auto mb-3">
          <Mountain className="w-6 h-6 text-moss" />
        </div>
        <p className="text-sm font-semibold text-forest">Loading</p>
      </div>
    </div>
  );

  const rows = Array.from(new Set(filtered.map((a) => a.category || 'Other')))
    .sort(byCategoryOrder)
    .map((category) => ({ category, items: filtered.filter((a) => (a.category || 'Other') === category) }));

  const renderCard = (adv: Adventure) => {
                    const dates = datesFor(adv.id);
                    const multi = dates.length > 1;
                    const prices = dates.map((d) => d.price);
                    const fromPrice = prices.length ? Math.min(...prices) : adv.price;
                    const priceVaries = prices.length > 1 && Math.max(...prices) !== fromPrice;
                    return (
                    <article
                      key={adv.id}
                      className="group relative shrink-0 snap-start w-[85%] sm:w-[340px] min-h-[480px] phone:w-[85vw] phone:min-h-[440px] phone:only:w-full overflow-hidden rounded-2xl border border-white/60 text-white shadow-sm flex flex-col justify-end"
                    >
                      {/* Same card for every trip: cover photo; a video plays on hover. Gallery shows on the details page. */}
                      <CardCover imageUrl={adv.imageUrl} videoUrl={adv.videoUrl} alt={adv.title} />
                      {/* Phone: the whole card opens the trip; Book now sits above this link */}
                      <Link href={`/adventures/${adv.id}`} aria-label={`${adv.title}, details`} className="absolute inset-0 z-[5] hidden phone:block" />
                      {/* Shade only the bottom where the text sits, so the photo stays clear */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-forest-deep/95 via-forest-deep/60 to-transparent" />
                      {multi && (
                        <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-moss px-3 py-1 text-xs font-semibold text-forest">
                          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                          {dates.length} dates available
                        </span>
                      )}
                      <div className="relative z-10 p-5 phone:pointer-events-none phone:p-4">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-moss">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{adv.location}</span>
                        </p>
                        <h3 className="font-display mt-1 text-xl font-medium tracking-tight leading-tight line-clamp-2">{adv.title}</h3>
                        {multi ? (
                          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Available dates">
                            {dates.slice(0, 3).map((d) => (
                              <li key={d.id} className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur-sm">
                                {shortDate(d.departureDate)}
                              </li>
                            ))}
                            {dates.length > 3 && (
                              <li className="rounded-lg px-2 py-1 text-xs font-semibold text-white/70">+{dates.length - 3} more</li>
                            )}
                          </ul>
                        ) : dates.length === 1 ? (
                          <p className="mt-2 text-xs text-white/80">
                            Next departure <span className="font-semibold text-white">{shortDate(dates[0].departureDate)}</span>
                          </p>
                        ) : null}
                        <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between phone:mt-3 phone:flex-col phone:items-stretch phone:gap-2.5">
                          <div className="phone:flex phone:items-baseline phone:gap-2">
                            <span className="text-2xs font-semibold text-moss/80 block">{priceVaries ? 'From' : 'Price'}</span>
                            <span className="font-display text-lg font-semibold tabular-nums">₱{fromPrice.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/adventures/${adv.id}?book=1`}
                              className="inline-flex min-h-[38px] phone:pointer-events-auto phone:min-h-[48px] phone:flex-1 phone:justify-center phone:text-base items-center gap-1.5 rounded-full bg-moss px-4 text-xs font-semibold text-forest hover:bg-white transition-colors shadow-sm"
                            >
                              Book now
                            </Link>
                            <Link href={`/adventures/${adv.id}`} className="inline-flex phone:hidden min-h-[38px] items-center justify-center rounded-full bg-white/10 px-3.5 text-xs font-semibold hover:bg-white/20 transition-colors">
                              Details
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                    );
  };

  return (
    <div className="min-h-screen bg-sand flex flex-col">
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
          <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">

            {/* Admin Switcher Notice */}
            {currentUser?.role === 'ADMIN' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-forest shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs sm:text-sm text-forest">Administrator session active</h3>
                    <p className="text-xs sm:text-xs text-muted mt-0.5 phone:hidden">
                      You are in Explorer preview mode. Access your management dashboard, bookings, routes, and coordinator tools in the Admin Control Panel.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-light shrink-0 self-start sm:self-auto shadow-sm"
                >
                  <span>Open admin portal</span>
                  <ArrowRight className="w-3.5 h-3.5 text-moss" />
                </Link>
              </div>
            )}

            {/* Adventure list: compact header, cards get the space */}
            <section>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 phone:sticky phone:top-[var(--app-top)] phone:z-20 phone:-mx-4 phone:-mt-4 phone:mb-2 phone:bg-sand phone:px-4 phone:pb-2 phone:pt-3">
                <div className="phone:hidden">
                  <h1 className="font-display text-3xl font-semibold text-forest tracking-tight">Open trails</h1>
                  <p className="text-xs text-muted mt-1">
                    {loadingAdventures ? 'Loading trips…' : `${filtered.length} ${filtered.length === 1 ? 'adventure' : 'adventures'} available`}
                  </p>
                </div>
                <div className="relative w-full md:w-80 phone:w-full">
                  <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    aria-label="Search adventures"
                    placeholder="Search mountains, trails, or destinations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-forest/20 text-xs text-forest outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
                  />
                </div>
              </div>

              {/* Category Tabs: built from the trips that exist; hidden when there's only one category */}
              {categories.length > 2 && (
              <div className="chip-row flex flex-wrap gap-2 mb-6 phone:mb-4">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-forest text-white shadow-sm'
                        : 'bg-white text-forest border border-forest/15 hover:bg-white/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              )}

              {loadingAdventures ? (
                <div className="py-20 text-center text-sm text-muted">Finding available trails</div>
              ) : filtered.length > 0 ? (
                <div className="space-y-10 phone:space-y-6">
                  {rows.map((row) => (
                    <CardRow key={row.category} title={row.category} seeAllHref={`/adventures?category=${encodeURIComponent(row.category)}`}>
                      {row.items.map((adv) => renderCard(adv))}
                    </CardRow>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center bg-white rounded-2xl border border-gray-200">
                  <p className="text-sm font-semibold text-forest">No expeditions match your search.</p>
                  <button onClick={() => { setSearchTerm(''); setSelectedCategory('All'); }} className="mt-3 text-xs font-semibold text-clay hover:underline">Reset filters</button>
                </div>
              )}
            </section>
          </main>

          <footer className="bg-forest-night py-6 text-white border-t border-white/10 mt-16 phone:hidden">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 text-xs text-white/50">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rotate-45 bg-moss"></span>
                <span>Biyahe ni Ray</span>
              </div>
              <Link href={`/my-bookings`} className="hover:text-white transition-colors">My bookings</Link>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
