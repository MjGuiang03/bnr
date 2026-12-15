'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAdventureById, getAllVideos } from '@/lib/db';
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
import { Adventure, VideoItem } from '@/types';

export default function AdventureDetailPage({ params }: { params: { id: string } }) {
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [trailVideos, setTrailVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
        <div className="text-center">
          <Mountain className="w-10 h-10 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-[#183a2b] font-manrope font-semibold text-xs tracking-wider uppercase">
            Loading expedition details...
          </p>
        </div>
      </div>
    );
  }

  if (!adventure) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center px-4">
        <div className="text-center bg-white p-8 sm:p-10 rounded-3xl border border-[#183a2b]/10 max-w-md w-full shadow-lg">
          <Mountain className="w-10 h-10 text-[#c56a43] mx-auto mb-3" />
          <h2 className="font-display font-bold text-2xl text-[#183a2b] mb-2">Expedition Not Found</h2>
          <p className="text-xs text-[#667068] mb-6">
            The adventure you requested is unavailable, expired, or has ended.
          </p>
          <Link
            href="/home"
            className="inline-flex w-full items-center justify-center rounded-full bg-[#183a2b] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#204937] transition-all"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const durationHours = Math.floor(adventure.duration / 60) || adventure.duration;

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e] antialiased font-manrope">
      {/* ── TOP NAV BAR ── */}
      <header className="sticky top-0 z-30 border-b border-[#183a2b]/10 bg-[#f4f0e6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 rounded-full border border-[#183a2b]/15 bg-white/80 px-4 py-1.5 text-xs font-semibold text-[#183a2b] hover:bg-white hover:border-[#183a2b]/30 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <Link href="/home" className="flex items-center gap-2 font-display font-bold text-base text-[#183a2b]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#c56a43]" />
            Biyahe Ni Ray
          </Link>

          <Link
            href={`/book/${adventure.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#183a2b] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#204937] transition-all"
          >
            <span>Book Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* ── MAIN CONTAINER ── */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* ── PRIMARY SECTION: HERO IMAGE + KEY BOOKING INFO & CTA ── */}
        <section className="rounded-[28px] border border-[#183a2b]/12 bg-white p-5 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Hero Image */}
            <div className="lg:col-span-7 relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#183a2b]/10">
              <img
                src={adventure.imageUrl}
                alt={adventure.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="rounded-full bg-[#183a2b]/85 backdrop-blur-md px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#d7dfc8]">
                  {adventure.category || 'Expedition'}
                </span>
                <span className="rounded-full bg-white/90 backdrop-blur-md px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#183a2b]">
                  {adventure.difficulty}
                </span>
              </div>
            </div>

            {/* Primary Info: Name, Price, Key Trip Info, Main CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#183a2b] leading-[1.1]">
                  {adventure.title}
                </h1>

                <div className="mt-4 flex items-baseline gap-2 pb-5 border-b border-[#183a2b]/10">
                  <span className="font-display text-4xl font-bold text-[#183a2b]">
                    ₱{adventure.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#667068]">per participant</span>
                </div>
              </div>

              {/* Key Trip Info */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-[#f4f0e6]/70 p-3.5 border border-[#183a2b]/8">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#c56a43]" /> Location
                  </div>
                  <div className="font-semibold text-[#183a2b] mt-1 truncate">
                    {adventure.location || 'Philippines'}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#f4f0e6]/70 p-3.5 border border-[#183a2b]/8">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#c56a43]" /> Duration
                  </div>
                  <div className="font-semibold text-[#183a2b] mt-1">{durationHours} Hours</div>
                </div>

                <div className="rounded-2xl bg-[#f4f0e6]/70 p-3.5 border border-[#183a2b]/8">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#c56a43]" /> Capacity
                  </div>
                  <div className="font-semibold text-[#183a2b] mt-1">
                    Max {adventure.maxParticipants} Pax
                  </div>
                </div>

                <div className="rounded-2xl bg-[#f4f0e6]/70 p-3.5 border border-[#183a2b]/8">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#667068] flex items-center gap-1">
                    <Compass className="w-3 h-3 text-[#c56a43]" /> Grade
                  </div>
                  <div className="font-semibold text-[#183a2b] mt-1">{adventure.difficulty}</div>
                </div>
              </div>

              {/* Primary CTA */}
              <div className="space-y-2.5 pt-1">
                <Link
                  href={`/book/${adventure.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#183a2b] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#204937] active:scale-[0.99] transition-all"
                >
                  <span>Book This Adventure</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-[11px] text-center text-[#667068] flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Includes DENR permits &amp; accredited local coordinators
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── SECONDARY DETAILS (LIGHTER, PLACED LOWER) ── */}
        <div className="space-y-6">
          {/* Overview */}
          <section className="rounded-2xl border border-[#183a2b]/10 bg-white/80 p-6 sm:p-7">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#667068] mb-2">
              About This Expedition
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#1b241e]/80">
              {adventure.description}
            </p>
          </section>

          {/* Trail Videos (if any) */}
          {trailVideos.length > 0 && (
            <section className="rounded-2xl border border-[#183a2b]/10 bg-white/80 p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-[#c56a43]" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#667068]">
                  Trail Reels &amp; Footage
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trailVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="overflow-hidden rounded-2xl border border-[#183a2b]/10 bg-[#10271c]"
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

          {/* Inclusions & Requirements side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {adventure.includes && adventure.includes.length > 0 && (
              <section className="rounded-2xl border border-[#183a2b]/10 bg-white/80 p-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#667068] mb-4">
                  Package Inclusions
                </h3>
                <div className="space-y-2.5">
                  {adventure.includes.map((item: string, idx: number) => (
                    <div key={idx} className="flex items-center gap-2.5 text-xs text-[#1b241e]/85">
                      <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {adventure.requirements && adventure.requirements.length > 0 && (
              <section className="rounded-2xl border border-[#183a2b]/10 bg-white/80 p-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#667068] mb-4">
                  What to Bring &amp; Guidelines
                </h3>
                <div className="space-y-2.5">
                  {adventure.requirements.map((req: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-[#1b241e]/85">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#183a2b]/10 text-[10px] font-bold text-[#183a2b] mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{req}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
