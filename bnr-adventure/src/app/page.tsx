'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAllAdventures, getAllVideos } from '@/lib/db';
import { initializeSampleData } from '@/lib/initialData';
import { Adventure, VideoItem } from '@/types';
import AuthModal from '@/components/AuthModal';
import {
  Compass,
  Calendar,
  MapPin,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  User as UserIcon,
  LogOut,
  Mountain,
  Users,
  Award,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [landingVideos, setLandingVideos] = useState<VideoItem[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    initializeSampleData()
      .then(() => Promise.all([
        getAllAdventures(true),
        getAllVideos({ placement: 'landing', activeOnly: true }),
      ]))
      .then(([data, vids]) => {
        setAdventures(data);
        setLandingVideos(vids);
      })
      .catch((err) => console.error(err));

    const syncUser = () => {
      const storedUser = localStorage.getItem('bnr-current-user') || sessionStorage.getItem('user');
      if (storedUser) {
        try {
          setCurrentUser(JSON.parse(storedUser));
        } catch (e) {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, []);

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setIsModalOpen(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('bnr-current-user');
    sessionStorage.removeItem('user');
    setCurrentUser(null);
  };

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e]">
      {/* ── GLASS NAVIGATION ── */}
      <header className="fixed inset-x-0 top-0 z-50 pt-3 px-3 sm:px-5">
        <div className="relative mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between rounded-full border border-white/25 bg-[#10271c]/70 px-5 sm:px-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_-1px_0_rgba(255,255,255,0.06),0_14px_45px_rgba(6,20,13,0.18)] backdrop-blur-[24px]">
          <Link href="#top" className="flex items-center gap-3 text-white font-display text-lg font-semibold">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/60 bg-white/10">
              <span className="h-3 w-3 rotate-45 rounded-sm bg-[#d7dfc8]"></span>
            </span>
            <span className="tracking-tight">Biyahe ni Ray</span>
          </Link>

          <div className="flex items-center gap-6">
            <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-white">
              <Link href="#expeditions" className="hover:text-[#d7dfc8] transition-colors">
                Expeditions
              </Link>
              <Link href="#approach" className="hover:text-[#d7dfc8] transition-colors">
                Our approach
              </Link>
              <Link href="#faq" className="hover:text-[#d7dfc8] transition-colors">
                FAQ
              </Link>
              <Link href="/adventures" className="hover:text-[#d7dfc8] transition-colors">
                All Trails
              </Link>
            </nav>

            <div className="flex items-center gap-2 pl-2 border-l border-white/20">
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/home"
                    className="flex items-center gap-2 rounded-full bg-[#d7dfc8] text-[#183a2b] px-4 py-1.5 text-xs font-bold hover:bg-white transition-all shadow-sm"
                  >
                    <span>Member Home</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={handleLogout}
                    title="Logout"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-red-500/30 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setIsModalOpen(true);
                    }}
                    className="min-h-[38px] px-3.5 text-white text-xs sm:text-sm font-semibold hover:text-[#d7dfc8] transition-colors"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setIsModalOpen(true);
                    }}
                    className="min-h-[38px] inline-flex items-center justify-center px-4 sm:px-5 rounded-full bg-[#d7dfc8] text-[#183a2b] text-xs sm:text-sm font-bold transition-all hover:bg-white hover:-translate-y-0.5"
                  >
                    Join the Journey
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* ── HERO SECTION ── */}
        <section className="relative min-h-[92svh] overflow-hidden bg-[#183a2b] text-white" id="top">
          <img
            className="absolute inset-0 h-full w-full object-cover"
            src="https://images.unsplash.com/photo-1658296742588-df6218e30675?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=90&w=2000"
            alt="Layered green Philippine mountains beneath a soft sky"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b1f16]/95 via-[#0b1f16]/65 to-[#0b1f16]/20 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10271c]/90 via-transparent to-[#10271c]/40" />

          <div className="relative z-10 mx-auto flex min-h-[92svh] w-[min(1340px,calc(100%-48px))] items-end pb-20 pt-36">
            <div className="max-w-[980px]">
              <p className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#d7dfc8]">
                <span className="h-px w-10 bg-current"></span>
                Small-group adventures across the Philippines
              </p>

              <h1 className="font-display text-[clamp(56px,8.5vw,132px)] font-medium leading-[0.88] tracking-[-0.07em]">
                Go where the
                <br />
                trail leads.
              </h1>
              <p className="mt-7 max-w-[620px] text-base sm:text-lg leading-[1.75] text-white/85 font-light">
                Thoughtful mountain, island, and heritage journeys designed for travelers who want to slow down, connect deeply with local communities, and feel the place.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="#expeditions"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#d7dfc8] px-7 text-sm font-bold text-[#183a2b] shadow-[0_10px_30px_rgba(7,25,16,0.24)] transition-all hover:bg-white hover:-translate-y-0.5"
                >
                  Explore expeditions
                </Link>
                {currentUser ? (
                  <Link
                    href="/home"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/50 px-6 text-sm font-bold text-white transition-all hover:border-white hover:bg-white/10 hover:-translate-y-0.5"
                  >
                    Go to Member Home →
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setIsModalOpen(true);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/50 px-6 text-sm font-bold text-white transition-all hover:border-white hover:bg-white/10 hover:-translate-y-0.5"
                  >
                    Start Your Adventure
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── EXPEDITIONS SECTION ── */}
        <section
          className="scroll-mt-24 py-24 [background:radial-gradient(circle_at_top_right,rgba(210,222,196,0.55),transparent_36%)]"
          id="expeditions"
        >
          <div className="mx-auto w-[min(1340px,calc(100%-48px))]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                  Featured expeditions
                </p>
                <h2 className="font-display mt-3 text-[clamp(40px,6vw,76px)] font-medium leading-[0.95] tracking-[-0.055em]">
                  Find your next wild place.
                </h2>
              </div>
              <Link
                href="/adventures"
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#183a2b] hover:text-[#c56a43]"
              >
                View all expeditions <span>→</span>
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {adventures.slice(0, 3).map((adv, idx) => (
                <article
                  key={adv.id}
                  className={`group relative min-h-[580px] overflow-hidden rounded-[30px] border border-white/60 text-white shadow-[0_24px_60px_rgba(24,58,43,0.12)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_30px_80px_rgba(24,58,43,0.22)] ${
                    idx === 1 ? 'lg:translate-y-6' : ''
                  }`}
                >
                  <img
                    src={adv.imageUrl || 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200'}
                    alt={adv.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d2418]/95 via-[#0d2418]/30 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-7 sm:p-8">
                    <div className="flex justify-between items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
                      <span className="flex items-center gap-1.5 bg-black/30 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                        <MapPin className="w-3 h-3 text-[#d7dfc8]" />
                        {adv.location}
                      </span>
                      <span className="bg-[#183a2b]/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                        {Math.round(adv.duration / 60)}h · {adv.difficulty}
                      </span>
                    </div>

                    <h3 className="font-display mt-4 text-3xl sm:text-4xl font-medium tracking-[-0.045em] leading-tight">
                      {adv.title}
                    </h3>

                    <p className="mt-3 text-xs text-white/75 line-clamp-2 leading-relaxed">
                      {adv.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-5">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#d7dfc8]/80 block">
                          Price per pax
                        </span>
                        <span className="font-display text-2xl font-bold text-white">
                          ₱{adv.price.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/book/${adv.id}`}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#d7dfc8] px-4 text-xs font-bold text-[#183a2b] shadow-sm transition-all hover:bg-white hover:scale-105"
                        >
                          Book now <span>↗</span>
                        </Link>
                        <Link
                          href={`/adventures/${adv.id}`}
                          className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-white/10 px-3.5 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/25"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── APPROACH SECTION ── */}
        <section
          className="mx-3 sm:mx-6 scroll-mt-24 overflow-hidden rounded-[34px] bg-[#183a2b] py-24 text-white shadow-[0_28px_80px_rgba(24,58,43,0.18)]"
          id="approach"
        >
          <div className="mx-auto grid w-[min(1340px,calc(100%-48px))] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-16">
            <div className="relative">
              <img
                className="aspect-[4/3] w-full rounded-[28px] object-cover shadow-[0_24px_60px_rgba(0,0,0,0.22)]"
                src="https://images.unsplash.com/photo-1553787506-183f60e310a3?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=88&w=1300"
                alt="Travelers standing together on a Philippine mountain summit"
              />
              <div className="absolute right-4 sm:right-8 -bottom-6 max-w-[250px] rounded-2xl border border-white/60 bg-[#f4f0e6]/95 p-5 text-[#1b241e] shadow-[0_16px_45px_rgba(0,0,0,0.18)] backdrop-blur-[10px]">
                <small className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#c56a43]">
                  Our Philosophy
                </small>
                <p className="font-display mt-2 text-xl font-medium leading-tight">
                  Enough time to look around.
                </p>
              </div>
            </div>

            <div className="lg:pl-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b9c7ad]">
                Travel differently
              </p>
              <h2 className="font-display mt-4 text-[clamp(44px,5.5vw,72px)] font-medium leading-[0.95] tracking-[-0.055em]">
                Slow down.
                <br />
                Look closer.
              </h2>
              <p className="mt-6 max-w-[560px] text-white/75 leading-relaxed text-base font-light">
                The best part is rarely the checkpoint alone. It is the morning coffee brewed over camp stoves, the quiet stretch of mossy forest, and the genuine stories shared with local guides along the trail.
              </p>
              <div className="mt-8 space-y-0">
                <div className="flex gap-4 border-t border-white/15 py-4 text-sm font-semibold">
                  <span className="text-[#b9c7ad] text-xs">01</span>
                  <span>Small-group pace with experienced local coordinators</span>
                </div>
                <div className="flex gap-4 border-t border-white/15 py-4 text-sm font-semibold">
                  <span className="text-[#b9c7ad] text-xs">02</span>
                  <span>Clear preparation guides, safety equipment, and permits</span>
                </div>
                <div className="flex gap-4 border-t border-white/15 py-4 text-sm font-semibold">
                  <span className="text-[#b9c7ad] text-xs">03</span>
                  <span>Ethical travel supporting indigenous & coastal host communities</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── TRAIL VIDEOS (DYNAMIC FROM ADMIN MEDIA) ── */}
        {landingVideos.length > 0 && (
          <section className="mx-auto w-[min(1340px,calc(100%-48px))] pt-20">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                  On the trail
                </p>
                <h2 className="font-display mt-2 text-[clamp(32px,4.5vw,56px)] font-medium leading-[0.98] tracking-[-0.045em] text-[#183a2b]">
                  Moments in motion.
                </h2>
              </div>
            </div>

            <div className={`grid gap-6 ${landingVideos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
              {landingVideos.map((vid) => (
                <div
                  key={vid.id}
                  className="overflow-hidden rounded-[24px] border border-[#183a2b]/15 bg-[#10271c] shadow-[0_18px_45px_rgba(24,58,43,0.14)]"
                >
                  <video
                    src={vid.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full aspect-video object-cover bg-black"
                  />
                  <div className="px-5 py-3.5 text-white flex items-center justify-between">
                    <span className="font-display text-sm font-medium">{vid.title}</span>
                    <span className="text-[10px] uppercase tracking-widest text-[#d7dfc8]/75 font-bold">
                      BNR Reel
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── PHOTO GALLERY ── */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 bg-[#e5eadb] p-3 sm:p-6 mt-16" aria-label="Adventure gallery">
          <img
            className="h-[260px] sm:h-[400px] w-full rounded-[22px] object-cover shadow-[0_18px_45px_rgba(24,58,43,0.12)] transition-transform duration-500 hover:-translate-y-1"
            src="https://images.unsplash.com/photo-1658296769881-f50967f4e740?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800"
            alt="Green mountain trail"
          />
          <img
            className="h-[260px] sm:h-[360px] lg:mt-10 w-full rounded-[22px] object-cover shadow-[0_18px_45px_rgba(24,58,43,0.12)] transition-transform duration-500 hover:-translate-y-1"
            src="https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800"
            alt="Turquoise island passage"
          />
          <img
            className="h-[260px] sm:h-[400px] w-full rounded-[22px] object-cover shadow-[0_18px_45px_rgba(24,58,43,0.12)] transition-transform duration-500 hover:-translate-y-1"
            src="https://images.unsplash.com/photo-1654846417877-9aa89d4b8365?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800"
            alt="Travelers swimming between rocks"
          />
          <img
            className="h-[260px] sm:h-[360px] lg:mt-10 w-full rounded-[22px] object-cover shadow-[0_18px_45px_rgba(24,58,43,0.12)] transition-transform duration-500 hover:-translate-y-1"
            src="https://images.unsplash.com/photo-1593994603115-deaa40043bae?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800"
            alt="Mountain beside clear water"
          />
        </section>

        {/* ── TESTIMONIAL ── */}
        <section className="py-24 px-6 text-center">
          <div className="mx-auto max-w-[1000px]">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
              Community Voice · Authentic Feedback
            </p>
            <blockquote className="font-display mt-6 text-[clamp(34px,5.5vw,62px)] font-medium leading-[1.1] tracking-[-0.045em] text-[#183a2b]">
              “We stopped counting viewpoints and started remembering how each place felt.”
            </blockquote>
            <p className="mt-6 text-sm text-[#667068]">
              Small-group expeditions curated with care across Philippine mountain peaks and archipelago trails.
            </p>
          </div>
        </section>

        {/* ── FAQ SECTION ── */}
        <section className="scroll-mt-24 border-t border-[#183a2b]/15 bg-white/40 py-24" id="faq">
          <div className="mx-auto grid w-[min(1340px,calc(100%-48px))] grid-cols-1 lg:grid-cols-[0.7fr_1.3fr] gap-14">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                Before you go
              </p>
              <h2 className="font-display mt-4 text-[clamp(44px,6vw,76px)] font-medium leading-[0.95] tracking-[-0.055em]">
                Good questions.
              </h2>
              <p className="mt-4 text-xs sm:text-sm text-[#667068] leading-relaxed">
                Everything you need to know about preparation, coordinators, and safety protocols before setting foot on the trail.
              </p>
            </div>
            <div className="border-t border-[#183a2b]/25">
              <details className="group border-b border-[#183a2b]/20 transition-colors open:bg-white/40" open>
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-6 px-2 font-bold text-[#183a2b]">
                  <span>Are the trips beginner-friendly?</span>
                  <span className="text-2xl font-light transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="m-0 max-w-[680px] pb-6 pl-2 pr-10 text-sm leading-relaxed text-[#667068]">
                  Each expedition includes a clear difficulty rating (Easy, Moderate, Hard) and preparation guide so you can choose a route that matches your pace and stamina.
                </p>
              </details>
              <details className="group border-b border-[#183a2b]/20 transition-colors open:bg-white/40">
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-6 px-2 font-bold text-[#183a2b]">
                  <span>What is included in the booking fee?</span>
                  <span className="text-2xl font-light transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="m-0 max-w-[680px] pb-6 pl-2 pr-10 text-sm leading-relaxed text-[#667068]">
                  Every trip clearly lists transport arrangements, accredited local guides, environmental fees and permits, safety gear, and community contributions.
                </p>
              </details>
              <details className="group border-b border-[#183a2b]/20 transition-colors open:bg-white/40">
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-6 px-2 font-bold text-[#183a2b]">
                  <span>Can I join as a solo traveler?</span>
                  <span className="text-2xl font-light transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="m-0 max-w-[680px] pb-6 pl-2 pr-10 text-sm leading-relaxed text-[#667068]">
                  Absolutely. Over 60% of Biyahe ni Ray participants join solo and leave with lifelong hiking companions.
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* ── CTA BANNER ── */}
        <section className="p-3 sm:p-6 pb-8" id="start">
          <div className="relative overflow-hidden rounded-[34px] bg-gradient-to-br from-[#c56a43] to-[#a94f31] px-6 sm:px-16 py-16 text-white shadow-[0_28px_70px_rgba(110,49,28,0.2)]">
            <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full border border-white/15 pointer-events-none" />
            <div className="absolute -top-16 -right-6 h-52 w-52 rounded-full border border-white/15 pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/75">
                  Ready when you are
                </p>
                <h2 className="font-display mt-3 text-[clamp(40px,6vw,72px)] font-medium leading-[0.95] tracking-[-0.055em]">
                  Your next story starts outside.
                </h2>
                <p className="mt-3 text-xs sm:text-sm text-white/80 max-w-md">
                  Join our upcoming departures across Luzon, Visayas, and Mindanao.
                </p>
              </div>

              {currentUser ? (
                <Link
                  href="/home"
                  className="min-h-[52px] inline-flex items-center justify-center self-start md:self-auto rounded-full bg-[#f4f0e6] px-8 font-bold text-[#183a2b] transition-all hover:bg-white hover:-translate-y-0.5 shadow-lg"
                >
                  Go to Member Home ↗
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setIsModalOpen(true);
                  }}
                  className="min-h-[52px] inline-flex items-center justify-center self-start md:self-auto rounded-full bg-[#f4f0e6] px-8 font-bold text-[#183a2b] transition-all hover:bg-white hover:-translate-y-0.5 shadow-lg"
                >
                  Start Your Adventure ↗
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="bg-[#14251c] py-12 text-white">
        <div className="mx-auto flex w-[min(1340px,calc(100%-48px))] flex-col md:flex-row items-start md:items-end justify-between gap-8">
          <div>
            <Link href="#top" className="flex items-center gap-3 font-display text-lg font-semibold">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-white/60 bg-white/10">
                <span className="h-3 w-3 rotate-45 rounded-sm bg-[#d7dfc8]"></span>
              </span>
              <span>Biyahe ni Ray</span>
            </Link>
            <p className="text-xs text-white/50 mt-3 max-w-sm">
              Community and mountain expeditions across the Philippines. Promoting sustainable, slow travel and trail stewardship.
            </p>
          </div>

          <nav className="flex flex-wrap gap-6 text-sm text-white/70">
            <Link href="#expeditions" className="hover:text-white transition-colors">
              Expeditions
            </Link>
            <Link href="#approach" className="hover:text-white transition-colors">
              Our approach
            </Link>
            <Link href="/adventures" className="hover:text-white transition-colors">
              All Trails
            </Link>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setIsModalOpen(true);
              }}
              className="hover:text-white transition-colors"
            >
              Member Login
            </button>
            <Link href="#top" className="hover:text-white transition-colors">
              Back to top ↑
            </Link>
          </nav>
        </div>
      </footer>

      <AuthModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialMode={authMode}
        onSuccess={(user) => {
          setCurrentUser(user);
          if (user?.role === 'ADMIN') {
            router.push('/admin');
          } else {
            router.push('/home');
          }
        }}
      />
    </div>
  );
}
