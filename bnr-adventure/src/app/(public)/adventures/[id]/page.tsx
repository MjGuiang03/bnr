'use client';

import { AdventureDetailSkeleton } from '@/frontend/components/skeletons/PublicSkeletons';
import PickupPointsList from '@/frontend/components/adventures/PickupPointsList';

import { useParams } from 'next/navigation';

import AdventureGallery from '@/frontend/components/adventures/AdventureGallery';
import Dialog from '@/frontend/components/ui/Dialog';
import BookingForm from '@/frontend/components/bookings/BookingForm';
import { usePhone } from '@/frontend/hooks/usePhone';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAdventureById, getAllVideos } from '@/frontend/data/client';
import {
  ArrowLeft,
  Users,
  MapPin,
  Mountain,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Compass,
  ArrowRight,
  Video
} from 'lucide-react';
import { Adventure, VideoItem, durationText } from '@/shared/types';

export default function AdventureDetailPage() {
  const params = useParams<{ id: string }>();
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [trailVideos, setTrailVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Booking modal. Opens on load when the URL has ?book=1 (e.g. "Book now" on the dashboard).
  const [bookingOpen, setBookingOpen] = useState(false);
  const phone = usePhone();
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('book') === '1') setBookingOpen(true);
  }, []);
  const closeBooking = () => {
    setBookingOpen(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('book')) {
      url.searchParams.delete('book');
      window.history.replaceState(null, '', url.toString());
    }
  };

  useEffect(() => {
    if (params?.id) {
      Promise.all([
        getAdventureById(params.id),
        getAllVideos({ placement: 'adventure', adventureId: params.id, activeOnly: true }),
      ])
        .then(([data, vids]) => {
          if (data) setAdventure(data);
          setTrailVideos(vids);
        })
        .finally(() => setLoading(false));
    }
  }, [params?.id]);

  if (loading) return <AdventureDetailSkeleton />;

  if (!adventure) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center px-4">
        <div className="text-center bg-white p-8 sm:p-10 rounded-2xl border border-forest/10 max-w-md w-full shadow-sm">
          <Mountain className="w-10 h-10 text-clay mx-auto mb-3" />
          <h2 className="font-display font-semibold text-2xl text-forest mb-2">Expedition not found</h2>
          <p className="text-xs text-muted mb-6">
            The adventure you requested is unavailable, expired, or has ended.
          </p>
          <Link
            href="/home"
            className="inline-flex w-full items-center justify-center rounded-full bg-forest px-5 py-3 text-xs font-semibold text-white hover:bg-forest-light transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }


  return (
    <div className="relative isolate min-h-screen bg-sand text-ink antialiased font-manrope">
      {/* Blurred trip photo behind the page, so the glass panels have something to frost */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <img src={adventure.imageUrl} alt="" className="h-full w-full scale-110 object-cover blur-2xl saturate-125" />
        <div className="absolute inset-0 bg-sand/55" />
      </div>
      {/* ── TOP NAV BAR ── */}
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/35 backdrop-blur-xl phone:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white/80 px-4 py-1.5 text-xs font-semibold text-forest whitespace-nowrap hover:bg-white hover:border-forest/30 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back<span className="hidden sm:inline"> to Home</span></span>
          </Link>

          <Link href="/home" className="hidden sm:flex items-center gap-2 font-display font-semibold text-base text-forest">
            <span className="w-2.5 h-2.5 rounded-full bg-clay" />
            Biyahe Ni Ray
          </Link>

          <button
            type="button"
            onClick={() => setBookingOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-white whitespace-nowrap shadow-sm hover:bg-forest-light transition-colors"
          >
            <span>Book now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ── MAIN CONTAINER ── */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 phone:px-4 phone:py-0 phone:space-y-6">
        {/* ── PRIMARY SECTION: HERO IMAGE + KEY BOOKING INFO & CTA ── */}
        <section className="bleed rounded-2xl border border-white/60 bg-white/40 backdrop-blur-xl p-5 sm:p-8 shadow-[0_8px_32px_rgba(16,39,28,0.12)] phone:px-4 phone:pb-5 phone:pt-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center phone:gap-4">
            {/* Hero media: photo, or main view + thumbnails when there are more */}
            <div className="lg:col-span-7 w-full">
              <AdventureGallery adventure={adventure} />
            </div>

            {/* Primary Info: Name, Price, Key Trip Info, Main CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6 phone:space-y-4">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-forest leading-[1.1] phone:text-[28px]">
                  {adventure.title}
                </h1>

                <div className="mt-4 flex items-baseline gap-2 pb-5 border-b border-forest/10 phone:hidden">
                  <span className="font-display text-4xl font-semibold text-forest">
                    ₱{adventure.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-muted">per participant</span>
                </div>
              </div>

              {/* Key Trip Info: one container, one row per fact */}
              <dl className="rounded-2xl border border-forest/10 bg-white px-4 text-sm shadow-sm divide-y divide-forest/10">
                {[
                  { label: 'Location', value: adventure.location || 'Philippines', Icon: MapPin },
                  { label: 'Duration', value: durationText(adventure), Icon: Clock },
                  { label: 'Capacity', value: `Max ${adventure.maxParticipants} joiners`, Icon: Users },
                  { label: 'Difficulty', value: adventure.difficulty, Icon: Compass },
                ].map(({ label, value, Icon }) => (
                  <div key={label} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-muted flex items-center gap-2 shrink-0">
                      <Icon className="w-4 h-4 text-forest/70" strokeWidth={1.75} /> {label}
                    </dt>
                    <dd className="font-semibold text-forest text-right min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>

              {/* Primary CTA */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBookingOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-forest-light active:scale-[0.99] transition-colors phone:hidden"
                >
                  <span>Book this adventure</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-xs text-center text-muted flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Includes DENR permits &amp; accredited local coordinators
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECONDARY DETAILS (LIGHTER, PLACED LOWER) ── */}
        <div className="space-y-6">
          {/* About, inclusions and what to bring: one container */}
          <section className="bleed rounded-2xl border border-white/60 bg-white/40 backdrop-blur-xl shadow-[0_8px_32px_rgba(16,39,28,0.1)] p-6 sm:p-7 phone:px-4 phone:py-5 divide-y divide-forest/10">
            <div className="pb-6">
              <h2 className="text-xs font-semibold text-muted mb-2">About this expedition</h2>
              <p className="text-sm sm:text-base leading-relaxed text-ink/80">{adventure.description}</p>
            </div>

            {((adventure.includes?.length ?? 0) > 0 || (adventure.requirements?.length ?? 0) > 0) && (
              <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {adventure.includes && adventure.includes.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-muted mb-3">Package inclusions</h3>
                    <ul className="space-y-2.5">
                      {adventure.includes.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-2.5 text-sm text-ink/85">
                          <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {adventure.requirements && adventure.requirements.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-muted mb-3">What to bring</h3>
                    <ol className="space-y-2.5">
                      {adventure.requirements.map((req: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-ink/85">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-forest/10 text-2xs font-semibold text-forest mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          {req}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}

            {(adventure.pickupPoints?.length ?? 0) > 0 && (
              <div className="pt-6">
                <h3 className="text-xs font-semibold text-muted mb-3">Pickup points</h3>
                <PickupPointsList points={adventure.pickupPoints} />
              </div>
            )}
          </section>

          {/* Trail Videos (if any) */}
          {trailVideos.length > 0 && (
            <section className="bleed rounded-2xl border border-white/60 bg-white/40 backdrop-blur-xl shadow-[0_8px_32px_rgba(16,39,28,0.1)] p-6 sm:p-7 phone:px-4 phone:py-5 space-y-4">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-clay" />
                <h3 className="text-xs font-semibold text-muted">
                  Trail Reels &amp; Footage
                </h3>
              </div>
              <div className="snap-row grid grid-cols-1 md:grid-cols-2 gap-4 [--snap:86%]">
                {trailVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="overflow-hidden rounded-2xl border border-forest/10 bg-forest-deep"
                  >
                    <video
                      src={vid.videoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full aspect-video object-cover bg-black"
                    />
                    <div className="px-4 py-2 text-xs font-medium text-white">
                      {vid.title}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        {/* Booking form in a modal; the details page stays visible, blurred, behind it */}
        <Dialog
          open={bookingOpen}
          onClose={closeBooking}
          title={`Book ${adventure.title}`}
          description={`${adventure.location} · ₱${adventure.price.toLocaleString()} per joiner`}
          size="md"
          dismissible={phone}
          blurBackdrop
          hideScrollbar
        >
          <BookingForm adventure={adventure} />
        </Dialog>

        {/* Phone: price and booking stay pinned at the bottom */}
        <div className="action-bar hidden phone:flex">
          <p className="flex-1 leading-tight">
            <span className="block text-xs text-muted">Per joiner</span>
            <span className="font-display text-2xl font-semibold text-forest tabular-nums">₱{adventure.price.toLocaleString()}</span>
          </p>
          <button
            type="button"
            onClick={() => setBookingOpen(true)}
            className="flex-[1.4] bg-forest font-semibold text-white"
          >
            Book now
          </button>
        </div>
      </main>
    </div>
  );
}
