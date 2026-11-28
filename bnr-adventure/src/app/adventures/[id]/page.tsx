'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAdventureById } from '@/lib/db';
import {
  ArrowLeft,
  Users,
  MapPin,
  Mountain,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Compass,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Adventure } from '@/types';

export default function AdventureDetailPage({ params }: { params: { id: string } }) {
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params?.id) {
      getAdventureById(params.id)
        .then((data) => {
          if (data) setAdventure(data);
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
            href="/adventures"
            className="inline-flex w-full items-center justify-center rounded-full bg-[#183a2b] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#204937] transition-all"
          >
            Browse All Expeditions
          </Link>
        </div>
      </div>
    );
  }

  const durationHours = Math.floor(adventure.duration / 60) || adventure.duration;

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e] antialiased">
      {/* ── TOP NAV BAR ── */}
      <header className="sticky top-0 z-30 border-b border-[#183a2b]/10 bg-[#f4f0e6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/adventures"
            className="inline-flex items-center gap-2 rounded-full border border-[#183a2b]/15 bg-white/70 px-4 py-1.5 text-xs font-semibold text-[#183a2b] hover:bg-white hover:border-[#183a2b]/30 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Expeditions</span>
          </Link>

          <Link href="/home" className="flex items-center gap-2 font-display font-bold text-base text-[#183a2b]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#c56a43]" />
            Biyahe Ni Ray
          </Link>

          <Link
            href={`/book/${adventure.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#183a2b] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#204937] transition-all"
          >
            <span>Reserve Slot</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* ── MAIN CONTAINER ── */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb & Tags */}
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#c56a43]">
            {adventure.category || 'Outdoor Trek'}
          </span>
          <span className="text-xs text-[#183a2b]/30">•</span>
          <span className="rounded-full bg-[#183a2b]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#183a2b]">
            {adventure.difficulty} Grade
          </span>
          {adventure.location && (
            <>
              <span className="text-xs text-[#183a2b]/30">•</span>
              <span className="inline-flex items-center gap-1 text-xs text-[#667068] font-medium">
                <MapPin className="w-3.5 h-3.5 text-[#c56a43]" />
                {adventure.location}
              </span>
            </>
          )}
        </div>

        {/* Title */}
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-[#183a2b] leading-[1.08] max-w-4xl">
          {adventure.title}
        </h1>

        {/* Hero Image Card */}
        <div className="relative mt-8 aspect-[16/9] max-h-[520px] w-full overflow-hidden rounded-[28px] border border-[#183a2b]/10 bg-slate-200 shadow-md">
          <img
            src={adventure.imageUrl}
            alt={adventure.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10271c]/70 via-transparent to-transparent" />

          <div className="absolute bottom-5 left-5 sm:bottom-8 sm:left-8 flex items-center gap-3">
            <div className="rounded-full bg-white/95 backdrop-blur-md px-5 py-2 text-xs font-bold text-[#183a2b] shadow-md border border-white/20">
              ₱{adventure.price.toLocaleString()} <span className="font-normal text-[#667068]">/ participant</span>
            </div>
          </div>
        </div>

        {/* Quick Highlights Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-4 text-center">
            <Clock className="w-4 h-4 text-[#c56a43] mx-auto mb-1.5" />
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#667068]">Duration</div>
            <div className="font-display text-lg font-bold text-[#183a2b] mt-0.5">{durationHours} Hours</div>
          </div>

          <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-4 text-center">
            <Users className="w-4 h-4 text-[#c56a43] mx-auto mb-1.5" />
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#667068]">Capacity</div>
            <div className="font-display text-lg font-bold text-[#183a2b] mt-0.5">Max {adventure.maxParticipants} Pax</div>
          </div>

          <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-4 text-center">
            <Compass className="w-4 h-4 text-[#c56a43] mx-auto mb-1.5" />
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#667068]">Difficulty</div>
            <div className="font-display text-lg font-bold text-[#183a2b] mt-0.5">{adventure.difficulty}</div>
          </div>

          <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-4 text-center">
            <ShieldCheck className="w-4 h-4 text-[#c56a43] mx-auto mb-1.5" />
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#667068]">Coordination</div>
            <div className="font-display text-lg font-bold text-[#183a2b] mt-0.5">BNR Certified</div>
          </div>
        </div>

        {/* ── 2-COLUMN BODY ── */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left 2 Cols: Description & Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Overview */}
            <section className="rounded-3xl border border-[#183a2b]/10 bg-white p-7 sm:p-9 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full bg-[#c56a43]" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-[#183a2b]/70">
                  Expedition Overview
                </h2>
              </div>
              <p className="text-base sm:text-lg leading-relaxed text-[#1b241e]/80 font-manrope">
                {adventure.description}
              </p>
            </section>

            {/* Inclusions */}
            {adventure.includes && adventure.includes.length > 0 && (
              <section className="rounded-3xl border border-[#183a2b]/10 bg-white p-7 sm:p-9 shadow-sm">
                <h3 className="font-display text-xl font-bold text-[#183a2b] mb-1">
                  What’s Included in This Package
                </h3>
                <p className="text-xs text-[#667068] mb-6 font-manrope">
                  All necessary logistics, fees, and safety preparations are arranged in advance.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {adventure.includes.map((item: string, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 rounded-2xl border border-[#183a2b]/10 bg-[#f4f0e6]/40 p-3.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0 mt-0.5" />
                      <span className="text-xs sm:text-sm font-medium text-[#1b241e] font-manrope">{item}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Requirements / Trail Essentials */}
            {adventure.requirements && adventure.requirements.length > 0 && (
              <section className="rounded-3xl border border-[#183a2b]/10 bg-white p-7 sm:p-9 shadow-sm">
                <h3 className="font-display text-xl font-bold text-[#183a2b] mb-1">
                  Trail Essentials & Guidelines
                </h3>
                <p className="text-xs text-[#667068] mb-6 font-manrope">
                  Recommended equipment and mindset to ensure a smooth, safe outdoor experience.
                </p>

                <div className="space-y-3">
                  {adventure.requirements.map((req: string, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 rounded-2xl border border-[#c56a43]/20 bg-[#c56a43]/5 p-3.5"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#183a2b] text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm text-[#1b241e] font-manrope">{req}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* BNR Trail Philosophy Note */}
            <div className="rounded-3xl border border-white/10 bg-[#183a2b] p-7 sm:p-9 text-white">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#d7dfc8] font-bold mb-2">
                <Sparkles className="w-4 h-4 text-[#d7dfc8]" />
                The BNR Standard
              </div>
              <h4 className="font-display text-2xl font-medium">Leave No Trace & Community Respect</h4>
              <p className="mt-2 text-xs sm:text-sm text-white/75 font-manrope leading-relaxed">
                Every Biyahe Ni Ray expedition follows strict Leave-No-Trace principles. We support local indigenous guides, respect cultural traditions, and ensure that Philippine trails remain clean and protected for generations to come.
              </p>
            </div>
          </div>

          {/* Right 1 Col: Sticky Booking Card */}
          <div>
            <div className="sticky top-24 rounded-3xl border border-[#183a2b]/15 bg-white p-7 sm:p-8 shadow-xl">
              <div className="text-center pb-6 border-b border-[#183a2b]/10">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#667068]">
                  Fixed Package Rate
                </div>
                <div className="font-display text-4xl sm:text-5xl font-bold text-[#183a2b] mt-1">
                  ₱{adventure.price.toLocaleString()}
                </div>
                <div className="text-xs text-[#667068] font-manrope mt-1">all-inclusive per joiner</div>
              </div>

              {/* Perks Checklist */}
              <div className="my-6 space-y-3 font-manrope">
                <div className="flex items-center gap-2.5 text-xs text-[#1b241e]/80">
                  <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0" />
                  <span>DENR Permits & Tourism Fees Pre-Arranged</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#1b241e]/80">
                  <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0" />
                  <span>Accredited Local Coordinators & Guides</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#1b241e]/80">
                  <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0" />
                  <span>First-Aid & Emergency Trail Support</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#1b241e]/80">
                  <CheckCircle2 className="w-4 h-4 text-[#183a2b] shrink-0" />
                  <span>Solo Joiners and Small Groups Welcome</span>
                </div>
              </div>

              {/* Action Buttons */}
              <Link
                href={`/book/${adventure.id}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#183a2b] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#204937] active:scale-[0.99] transition-all"
              >
                <span>Book This Adventure</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/adventures"
                className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-[#183a2b]/20 bg-transparent py-2.5 text-xs font-semibold text-[#183a2b] hover:bg-[#183a2b]/5 transition-all"
              >
                Explore Other Destinations
              </Link>

              {/* BNR Badge Footer */}
              <div className="mt-8 pt-6 border-t border-[#183a2b]/10 text-center">
                <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-[#667068]">
                  <Mountain className="w-3.5 h-3.5 text-[#c56a43]" />
                  <span>Biyahe Ni Ray · Est. 2017</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
