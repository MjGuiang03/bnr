import { Skeleton, SkeletonRegion, SkeletonText, repeat } from '@/frontend/components/ui/Skeleton';
import { TallTripCardSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

/*
 * Skeletons for the public pages: trip catalogue, trip details, landing featured cards,
 * sign-in forms and legal pages. Class names copy the real markup.
 */

/** Same box as AdventureCard (photo on top, body below). */
function AdventureCardSkeleton() {
  return (
    <div className="rounded-2xl bg-white border border-forest/10 overflow-hidden shadow-sm">
      <Skeleton className="h-56 phone:h-48 rounded-none" />
      <div className="p-5 sm:p-6 phone:p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-5 w-4/5 mb-2" />
        <div className="flex items-center gap-4 mb-5 phone:mb-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="flex items-center justify-between pt-4 phone:pt-3 border-t border-forest/10">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-6 w-20" />
          </div>
          <Skeleton className="w-9 h-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** The catalogue grid on /adventures. */
export function AdventureGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading trips" className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 phone:grid-cols-1 phone:gap-4">
      {repeat(count, (i) => <AdventureCardSkeleton key={i} />)}
    </SkeletonRegion>
  );
}

/** Whole /adventures page, for route changes. */
export function AdventuresPageSkeleton() {
  return (
    <div className="min-h-screen bg-sand font-manrope">
      <div className="phone:hidden bg-forest py-14 px-4 sm:px-6 lg:px-8 border-b border-white/10">
        <div className="max-w-6xl mx-auto">
          <Skeleton tone="dark" className="h-4 w-28 mb-6" />
          <div className="max-w-3xl mx-auto flex flex-col items-center">
            <Skeleton tone="dark" className="h-6 w-40 rounded-full mb-4" />
            <Skeleton tone="dark" className="h-12 sm:h-16 w-4/5" />
            <Skeleton tone="dark" className="h-4 w-3/5 mt-3" />
            <Skeleton tone="dark" className="h-12 w-full max-w-xl rounded-full mt-8" />
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {repeat(5, (i) => <Skeleton key={i} tone="dark" className="h-8 w-20 rounded-full" />)}
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 phone:px-4 phone:py-4 phone:space-y-4">
        <div className="phone:hidden flex items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-forest/10 shadow-sm">
          <div className="flex items-center gap-2">
            {repeat(4, (i) => <Skeleton key={i} className="h-7 w-16 rounded-full" />)}
          </div>
          <Skeleton className="h-8 w-48 rounded-xl" />
        </div>
        <AdventureGridSkeleton />
      </div>
    </div>
  );
}

/** /adventures/[id]: gallery + booking panel, then the about section. */
export function AdventureDetailSkeleton() {
  return (
    <SkeletonRegion label="Loading trip details" className="relative min-h-screen bg-sand font-manrope">
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/35 phone:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-8 w-32 rounded-full" />
          <Skeleton className="h-4 w-28 hidden sm:block" />
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 phone:px-4 phone:py-0 phone:space-y-6">
        <section className="bleed rounded-2xl border border-white/60 bg-white/40 p-5 sm:p-8 phone:px-4 phone:pb-5 phone:pt-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center phone:gap-4">
            <div className="lg:col-span-7 w-full">
              <Skeleton className="aspect-[4/3] lg:aspect-auto lg:h-[460px] w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-5 space-y-6 phone:space-y-4">
              <div>
                <Skeleton className="h-9 w-4/5" />
                <Skeleton className="h-9 w-1/2 mt-2" />
                <div className="mt-4 flex items-baseline gap-2 pb-5 border-b border-forest/10 phone:hidden">
                  <Skeleton className="h-10 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-white px-4 divide-y divide-forest/10">
                {repeat(5, (i) => (
                  <div key={i} className="flex items-center justify-between gap-4 py-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                ))}
              </div>
              <div className="space-y-2.5 pt-1">
                <Skeleton className="h-12 w-full rounded-full" />
                <Skeleton className="h-3 w-48 mx-auto" />
              </div>
            </div>
          </div>
        </section>
        <section className="bleed rounded-2xl border border-white/60 bg-white/40 p-6 sm:p-7 phone:px-4 phone:py-5 divide-y divide-forest/10">
          <div className="pb-6">
            <Skeleton className="h-3 w-36 mb-3" />
            <SkeletonText lines={4} lineClassName="h-4" />
          </div>
          <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {repeat(2, (c) => (
              <div key={c}>
                <Skeleton className="h-3 w-32 mb-3" />
                <div className="space-y-2.5">
                  {repeat(4, (i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <Skeleton className="w-4 h-4 rounded-full shrink-0" />
                      <Skeleton className="h-4 w-3/5" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </SkeletonRegion>
  );
}

/** The three featured cards on the landing page. */
export function FeaturedTripsSkeleton() {
  return (
    <SkeletonRegion label="Loading featured trips" className="snap-row mt-12 phone:mt-3 [--snap:85vw] grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {repeat(3, (i) => (
        <TallTripCardSkeleton key={i} className="min-h-[520px] phone:min-h-[400px]" />
      ))}
    </SkeletonRegion>
  );
}

/** Sign-in, sign-up and password pages: the centred form card. */
export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <SkeletonRegion label="Loading" className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope phone:items-start phone:bg-sand-light">
      <div className="w-full max-w-[420px] rounded-2xl bg-sand p-8 shadow-sm border border-forest/15 phone:border-0 phone:bg-transparent phone:p-0 phone:pt-2 phone:shadow-none">
        <div className="flex items-center justify-between pb-6 border-b border-forest/15 mb-6 phone:hidden">
          <div className="flex items-center gap-3">
            <Skeleton className="w-9 h-9 rounded-full" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-3 w-12" />
        </div>
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-56 mt-2" />
        <div className="mt-6 space-y-4">
          {repeat(fields, (i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** Terms and privacy pages (LegalPage layout). */
export function LegalPageSkeleton() {
  return (
    <SkeletonRegion label="Loading" className="min-h-screen bg-sand flex flex-col font-manrope">
      <header className="border-b border-forest/15">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-3 w-10" />
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-3 w-32 mt-3" />
        <div className="mt-8 space-y-8">
          {repeat(4, (i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-5 w-48" />
              <SkeletonText lines={3} lineClassName="h-3.5" />
            </div>
          ))}
        </div>
      </main>
    </SkeletonRegion>
  );
}
