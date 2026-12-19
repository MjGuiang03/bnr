'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAllAdventures, getAllVideos, logout } from '@/frontend/data/client';
import { initializeSampleData } from '@/shared/localStore/demoSeed';
import { Adventure, VideoItem } from '@/shared/types';
import AuthModal from '@/frontend/components/auth/AuthModal';
import { ArrowRight, ArrowUpRight, LogOut, MapPin, Plus } from 'lucide-react';
import CardCover from '@/frontend/components/adventures/CardCover';
import Logo from '@/frontend/components/ui/Logo';
import { safeNext } from '@/frontend/lib/safeNext';
import { LegalLink } from '@/frontend/components/legal/LegalModal';
import { FeaturedTripsSkeleton } from '@/frontend/components/skeletons/PublicSkeletons';

const eyebrow = 'text-sm font-medium text-clay-deep';
const btnPrimary =
  'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-moss px-8 text-base font-semibold text-forest transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss';
const btnGhost =
  'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/40 px-8 text-base font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

function TrailMarker({ items, tone = 'light' }: { items: string[]; tone?: 'light' | 'dark' }) {
  return (
    <p
      className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums ${
        tone === 'light' ? 'text-white/80' : 'text-muted'
      }`}
    >
      {items.map((item, i) => (
        <span key={item} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-current opacity-60" />}
          {item}
        </span>
      ))}
    </p>
  );
}

const FEATURED = ['kayapa quadpeak', 'mt. tapulao', 'mt. apo'];
/** The three trips shown on the landing page, in this order. Missing ones are filled from the rest. */
function featuredTrips(all: Adventure[]) {
  const picked = FEATURED.map((t) => all.find((a) => a.title.trim().toLowerCase() === t)).filter(Boolean) as Adventure[];
  const rest = all.filter((a) => !picked.includes(a));
  return [...picked, ...rest].slice(0, 3);
}

export default function LandingPage() {
  const router = useRouter();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [landingVideos, setLandingVideos] = useState<VideoItem[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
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
      .catch((err) => console.error(err))
      .finally(() => setLoadingTrips(false));

    const syncUser = () => {
      const storedUser = localStorage.getItem('bnr-current-user') || sessionStorage.getItem('user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          setCurrentUser(user);
          // The landing page is for visitors. Signed-in users go to their own start page.
          if (user?.id) router.replace(user.role === 'ADMIN' ? '/admin' : '/home');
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

  // Where to go after logging in from the side panel (e.g. the trip whose "Book now" was clicked).
  const [afterAuth, setAfterAuth] = useState<string | null>(null);

  const openAuth = (mode: 'login' | 'signup', next: string | null = null) => {
    setAuthMode(mode);
    setAfterAuth(next);
    setIsModalOpen(true);
  };

  // /login, /register and signed-out member pages land here as /?auth=login&next=/my-bookings.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const auth = params.get('auth');
    if (auth !== 'login' && auth !== 'signup') return;
    openAuth(auth, safeNext(params.get('next')));
    window.history.replaceState(null, '', window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await logout();
    setCurrentUser(null);
  };

  const faqs = [
    {
      q: 'Are the trips beginner-friendly?',
      a: 'Each expedition includes a clear difficulty rating (Easy, Moderate, Hard) and preparation guide so you can choose a route that matches your pace and stamina.',
    },
    {
      q: 'What is included in the booking fee?',
      a: 'Every trip clearly lists transport arrangements, accredited local guides, environmental fees and permits, safety gear, and community contributions.',
    },
    {
      q: 'Can I join as a solo traveler?',
      a: 'Yes. You join a small group led by experienced local coordinators, so you never hike alone.',
    },
  ];

  return (
    <div className="min-h-screen bg-sand text-ink">
      {/* Navigation */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-forest-deep/95 phone:z-30 phone:border-0 phone:bg-forest phone:pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 phone:h-14 w-[min(1340px,calc(100%-var(--gutter)))] items-center justify-between">
          <Link href="#top" className="tap flex items-center gap-3 font-display text-lg font-medium text-white">
            <Logo size={36} />
            Biyahe ni Ray
          </Link>

          <div className="flex items-center gap-8">
            <nav className="hidden items-center gap-8 text-sm text-white/80 md:flex phone:hidden">
              <Link href="#expeditions" className="transition-colors hover:text-white">Expeditions</Link>
              <Link href="#approach" className="transition-colors hover:text-white">Our approach</Link>
              <Link href="#faq" className="transition-colors hover:text-white">FAQ</Link>
            </nav>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/home"
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-full bg-moss px-4 text-sm font-semibold text-forest transition-colors hover:bg-white"
                >
                  Member home
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
                <button
                  onClick={handleLogout}
                  title="Log out"
                  aria-label="Log out"
                  className="grid h-9 w-9 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="text-sm text-white/80 transition-colors hover:text-white phone:hidden"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="inline-flex min-h-[36px] items-center rounded-full bg-moss px-4 text-sm font-semibold text-forest transition-colors hover:bg-white"
                >
                  Join a trip
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative min-h-[92svh] phone:min-h-[72svh] overflow-hidden bg-forest text-white" id="top">
          <img
            className="absolute inset-0 h-full w-full object-cover"
            src="https://images.unsplash.com/photo-1658296742588-df6218e30675?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=90&w=2000"
            alt="Layered green Philippine mountains beneath a soft sky"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/90 via-forest-deep/55 to-forest-deep/10 phone:bg-gradient-to-t phone:via-forest-deep/60" />

          <div className="relative z-10 mx-auto flex min-h-[92svh] phone:min-h-[72svh] phone:pb-10 phone:pt-20 w-[min(1340px,calc(100%-var(--gutter)))] items-end pb-20 pt-32">
            <div className="max-w-[880px]">
              <TrailMarker items={['Mountains', 'Islands', 'Heritage', 'Small groups']} />

              <h1 className="mt-6 font-display text-[clamp(52px,8vw,120px)] font-medium leading-[0.92] tracking-[-0.04em] phone:mt-3 phone:text-[44px]">
                Go where the
                <br />
                trail leads
              </h1>
              <p className="mt-8 max-w-[600px] text-lg leading-relaxed text-white/85 phone:mt-4 phone:text-base phone:leading-normal">
                Thoughtful mountain, island, and heritage journeys across the Philippines, for travelers who want to slow down, connect with local communities, and feel the place.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3 phone:mt-5 phone:flex-nowrap phone:gap-2 phone:[&>*]:flex-1 phone:[&>*]:whitespace-nowrap phone:[&>*]:px-3">
                <Link href="#expeditions" className={btnPrimary}>
                  Explore expeditions
                </Link>
                {currentUser ? (
                  <Link href="/home" className={btnGhost}>
                    Member home
                  </Link>
                ) : (
                  <button type="button" onClick={() => openAuth('signup')} className={btnGhost}>
                    Join a trip
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Expeditions */}
        <section className="scroll-mt-24 py-24 phone:scroll-mt-14 phone:py-8 phone:min-h-[calc(100svh-3.5rem-env(safe-area-inset-top))] phone:flex phone:flex-col phone:justify-center" id="expeditions">
          <div className="mx-auto w-[min(1340px,calc(100%-var(--gutter)))]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end phone:flex-row phone:items-end phone:gap-3">
              <div>
                <p className={`${eyebrow} phone:hidden`}>Featured expeditions</p>
                <h2 className="mt-3 font-display text-[clamp(40px,5.5vw,72px)] font-medium leading-[0.95] tracking-[-0.035em] phone:mt-0 phone:text-2xl phone:font-semibold phone:tracking-tight">
                  Find your next wild place
                </h2>
              </div>
              {/* The full trip list is on the member home page; signed-out visitors log in first. */}
              <Link
                href="/home"
                onClick={(e) => {
                  if (currentUser) return;
                  e.preventDefault();
                  openAuth('login', '/home');
                }}
                className="tap inline-flex shrink-0 items-center gap-2 phone:gap-1 text-sm font-medium text-forest transition-colors hover:text-clay-deep"
              >
                <span>View all<span className="phone:hidden"> expeditions</span></span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

            {loadingTrips ? (
              <FeaturedTripsSkeleton />
            ) : (
            <div className="snap-row mt-12 phone:mt-3 [--snap:85vw] grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredTrips(adventures).map((adv) => (
                <article
                  key={adv.id}
                  className="group relative min-h-[520px] phone:min-h-[400px] overflow-hidden rounded-2xl text-white"
                >
                  <CardCover imageUrl={adv.imageUrl} videoUrl={adv.videoUrl} alt={adv.title} />
                  {/* Shade only the bottom where the text sits, so the photo stays clear */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-forest-deep/95 via-forest-deep/60 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 phone:p-4">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-moss">
                      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{adv.location}</span>
                    </p>

                    <h3 className="mt-1 font-display text-2xl font-medium leading-tight tracking-[-0.02em] line-clamp-2">
                      {adv.title}
                    </h3>

                    <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 phone:mt-3 phone:flex-col phone:items-stretch phone:gap-2.5">
                      <div className="phone:flex phone:items-baseline phone:gap-2">
                        <span className="block text-2xs font-semibold text-moss/80">Price</span>
                        <span className="font-display text-xl font-medium tabular-nums text-white">
                          ₱{adv.price.toLocaleString()}
                        </span>
                      </div>

                      {/* Only visitors see this page: log in via the side panel, then land on the booking. */}
                      <button
                        type="button"
                        onClick={() => openAuth('login', `/adventures/${adv.id}?book=1`)}
                        className="inline-flex min-h-[40px] phone:min-h-[48px] phone:justify-center phone:text-base items-center gap-1 rounded-full bg-moss px-4 text-sm font-semibold text-forest transition-colors hover:bg-white"
                      >
                        Book now
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            )}
          </div>
        </section>

        {/* Approach */}
        <section className="scroll-mt-16 bg-forest py-24 text-white phone:scroll-mt-14 phone:py-8 phone:min-h-[calc(100svh-3.5rem-env(safe-area-inset-top))] phone:flex phone:flex-col phone:justify-center" id="approach">
          <div className="mx-auto grid w-[min(1340px,calc(100%-var(--gutter)))] grid-cols-1 items-center gap-16 phone:gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative">
              <img
                className="aspect-[4/3] phone:aspect-[16/9] w-full rounded-2xl object-cover"
                src="https://images.unsplash.com/photo-1553787506-183f60e310a3?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=88&w=1300"
                alt="Travelers standing together on a Philippine mountain summit"
              />
              <div className="phone:hidden absolute -bottom-6 right-4 max-w-[240px] rounded-xl bg-sand p-5 text-ink shadow-[0_8px_24px_rgba(0,0,0,0.16)] sm:right-8">
                <p className="text-sm text-clay-deep">Our philosophy</p>
                <p className="mt-2 font-display text-xl font-medium leading-tight">
                  Enough time to look around
                </p>
              </div>
            </div>

            <div className="min-w-0 lg:pl-8">
              <p className="text-sm font-medium text-moss">Travel differently</p>
              <h2 className="mt-4 font-display text-[clamp(44px,5.5vw,72px)] font-medium leading-[0.95] tracking-[-0.035em] phone:mt-1 phone:text-[28px] phone:font-semibold phone:tracking-tight">
                Slow down.{' '}
                <br className="phone:hidden" />
                Look closer
              </h2>
              <p className="mt-6 max-w-[560px] text-base leading-relaxed text-white/75 phone:mt-2 phone:leading-normal">
                The best part is rarely the checkpoint alone. It is the morning coffee brewed over camp stoves, the quiet stretch of mossy forest, and the genuine stories shared with local guides along the trail.
              </p>
              <ul className="snap-row mt-8 phone:mt-4 [--snap:72%]">
                {[
                  'Small-group pace with experienced local coordinators',
                  'Clear preparation guides, safety equipment, and permits',
                  'Ethical travel supporting indigenous and coastal host communities',
                ].map((item, i) => (
                  <li key={item} className="flex gap-4 border-t border-white/15 py-4 text-base phone:flex-col phone:gap-1 phone:rounded-2xl phone:border-0 phone:bg-white/10 phone:p-4">
                    <span className="w-6 shrink-0 font-mono text-sm tabular-nums text-white/50">0{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Trail videos */}
        {landingVideos.length > 0 && (
          <section className="mx-auto w-[min(1340px,calc(100%-var(--gutter)))] pt-24 phone:pt-6">
            <div className="mb-8 phone:mb-3">
              <p className={`${eyebrow} phone:hidden`}>On the trail</p>
              <h2 className="mt-3 font-display text-[clamp(32px,4.5vw,56px)] font-medium leading-[0.98] tracking-[-0.03em] text-forest phone:mt-0 phone:text-2xl phone:font-semibold phone:tracking-tight">
                Moments in motion
              </h2>
            </div>

            <div className={`snap-row [--snap:86%] grid gap-6 ${landingVideos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
              {landingVideos.map((vid) => (
                <div key={vid.id} className="overflow-hidden rounded-2xl bg-forest-deep">
                  <video
                    src={vid.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full bg-black object-cover"
                  />
                  <div className="flex items-center justify-between px-5 py-4 text-white">
                    <span className="font-display text-base font-medium">{vid.title}</span>
                    <span className="text-sm text-white/50">BNR reel</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gallery */}
        <section
          className="snap-row [--snap:64%] mx-auto mt-24 phone:mt-6 grid w-[min(1340px,calc(100%-var(--gutter)))] phone:!mx-0 phone:!w-full grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4"
          aria-label="Adventure gallery"
        >
          {[
            ['https://images.unsplash.com/photo-1658296769881-f50967f4e740?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800', 'Green mountain trail'],
            ['https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800', 'Turquoise island passage'],
            ['https://images.unsplash.com/photo-1654846417877-9aa89d4b8365?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800', 'Travelers swimming between rocks'],
            ['https://images.unsplash.com/photo-1593994603115-deaa40043bae?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=800', 'Mountain beside clear water'],
          ].map(([src, alt]) => (
            <img key={src} className="h-[240px] w-full rounded-xl object-cover sm:h-[360px] phone:h-[200px]" src={src} alt={alt} />
          ))}
        </section>

        {/* Testimonial */}
        <section className="px-6 py-24 text-center phone:hidden">
          <div className="mx-auto max-w-[960px]">
            <p className={eyebrow}>From the trail</p>
            <blockquote className="mt-6 font-display text-[clamp(32px,5vw,56px)] font-medium leading-[1.1] tracking-[-0.03em] text-forest">
              “We stopped counting viewpoints and started remembering how each place felt.”
            </blockquote>
            <p className="mt-6 text-sm text-muted">
              Small-group expeditions across Philippine mountain peaks and archipelago trails
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="scroll-mt-16 border-t border-ink/10 py-24 phone:scroll-mt-14 phone:border-0 phone:py-8 phone:min-h-[calc(100svh-3.5rem-env(safe-area-inset-top))] phone:flex phone:flex-col phone:justify-center" id="faq">
          <div className="mx-auto grid w-[min(1340px,calc(100%-var(--gutter)))] grid-cols-1 gap-12 phone:gap-3 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <p className={`${eyebrow} phone:hidden`}>Before you go</p>
              <h2 className="mt-4 font-display text-[clamp(44px,5.5vw,72px)] font-medium leading-[0.95] tracking-[-0.035em] phone:mt-0 phone:text-2xl phone:font-semibold phone:tracking-tight">
                Good questions
              </h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-muted phone:hidden">
                What to know about preparation, coordinators, and safety before you set foot on the trail.
              </p>
            </div>
            <div className="border-t border-ink/15">
              {faqs.map((f, i) => (
                <details key={f.q} className="group border-b border-ink/15" open={i === 0}>
                  <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 text-lg phone:text-base font-medium text-forest">
                    <span>{f.q}</span>
                    <Plus
                      className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
                      strokeWidth={1.5}
                    />
                  </summary>
                  <p className="max-w-[680px] pb-6 pr-10 text-base leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-clay-deep text-white phone:hidden" id="start">
          <div className="mx-auto flex w-[min(1340px,calc(100%-var(--gutter)))] flex-col justify-between gap-8 py-20 md:flex-row md:items-end">
            <div>
              <p className="text-sm text-white/75">Ready when you are</p>
              <h2 className="mt-3 font-display text-[clamp(40px,5.5vw,72px)] font-medium leading-[0.95] tracking-[-0.035em]">
                Your next story starts outside
              </h2>
              <p className="mt-4 max-w-md text-base text-white/80">
                Upcoming departures across Luzon, Visayas, and Mindanao
              </p>
            </div>

            {currentUser ? (
              <Link
                href="/home"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 self-start rounded-full bg-sand px-8 font-semibold text-forest transition-colors hover:bg-white md:self-auto"
              >
                Member home
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('signup')}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 self-start rounded-full bg-sand px-8 font-semibold text-forest transition-colors hover:bg-white md:self-auto"
              >
                Join a trip
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-forest-night py-12 text-white phone:hidden">
        <div className="mx-auto flex w-[min(1340px,calc(100%-var(--gutter)))] flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <Link href="#top" className="tap flex items-center gap-3 font-display text-lg font-medium">
              <Logo size={36} />
              Biyahe ni Ray
            </Link>
            <p className="mt-4 max-w-sm text-sm text-white/60">
              Community and mountain expeditions across the Philippines, built on slow travel and trail stewardship
            </p>
          </div>

          <nav className="flex flex-wrap gap-6 text-sm text-white/70">
            <Link href="#expeditions" className="transition-colors hover:text-white">Expeditions</Link>
            <Link href="#approach" className="transition-colors hover:text-white">Our approach</Link>
            <Link
              href="/home"
              onClick={(e) => {
                if (currentUser) return;
                e.preventDefault();
                openAuth('login', '/home');
              }}
              className="transition-colors hover:text-white"
            >
              All trails
            </Link>
            <button type="button" onClick={() => openAuth('login')} className="transition-colors hover:text-white">
              Member login
            </button>
            <LegalLink doc="privacy" className="transition-colors hover:text-white">Privacy</LegalLink>
            <LegalLink doc="terms" className="transition-colors hover:text-white">Terms</LegalLink>
            <Link href="#top" className="transition-colors hover:text-white">Back to top</Link>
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
            router.push(afterAuth || '/home');
          }
        }}
      />
    </div>
  );
}
