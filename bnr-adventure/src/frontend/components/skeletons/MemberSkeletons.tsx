import type { ReactNode } from 'react';
import { Skeleton, SkeletonRegion, SkeletonText, repeat } from '@/frontend/components/ui/Skeleton';

/*
 * Skeletons for the signed-in member pages. Class names copy the real pages
 * (AppHeader, AppSidebar, each page's <main>) so the swap to real content does not shift.
 */

/* ── Shell: AppHeader + AppSidebar ─────────────────────────────────────────── */

function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 bg-forest border-b border-white/10 shadow-sm h-16 flex items-center px-4 sm:px-6 phone:hidden">
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton tone="dark" className="w-9 h-9 rounded-full" />
          <Skeleton tone="dark" className="h-4 w-28" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton tone="dark" className="w-8 h-8 rounded-full" />
          <Skeleton tone="dark" className="w-8 h-8 rounded-full" />
          <Skeleton tone="dark" className="h-8 w-24 rounded-full" />
        </div>
      </div>
    </header>
  );
}

function SidebarSkeleton() {
  return (
    <aside className="hidden lg:flex sticky top-16 h-[calc(100dvh-4rem)] w-56 shrink-0 bg-forest-night flex-col justify-between p-3 border-r border-white/10 phone:hidden">
      <div className="space-y-3">
        {[2, 2, 4].map((items, s) => (
          <div key={s} className={s > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
            <Skeleton tone="dark" className="h-3 w-24 mx-2.5 mb-2" />
            <div className="space-y-0.5">
              {repeat(items, (i) => (
                <div key={i} className="flex items-center gap-2.5 px-2.5 py-1.5">
                  <Skeleton tone="dark" className="w-3.5 h-3.5 rounded" />
                  <Skeleton tone="dark" className="h-3 w-24" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="pt-2.5 border-t border-white/15 space-y-2 mt-2.5">
        <div className="flex items-center gap-3 px-2 py-2">
          <Skeleton tone="dark" className="w-9 h-9 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton tone="dark" className="h-3 w-20" />
            <Skeleton tone="dark" className="h-3 w-28" />
          </div>
        </div>
        <Skeleton tone="dark" className="h-8 w-full rounded-xl" />
      </div>
    </aside>
  );
}

/** Header + sidebar around a page body. Used while the signed-in user is still loading. */
export function MemberShellSkeleton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <SkeletonRegion label={label} className="min-h-screen bg-sand flex flex-col font-manrope">
      <HeaderSkeleton />
      <div className="flex flex-1">
        <SidebarSkeleton />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </SkeletonRegion>
  );
}

/* ── Home: rows of tall trip cards ─────────────────────────────────────────── */

/** Same box as the tall photo card on /home (and the featured cards on the landing page). */
export function TallTripCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-2xl bg-forest/[0.06] flex flex-col justify-end ${className}`}>
      <div className="p-5 phone:p-4 space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-6 w-2/5" />
        <div className="mt-4 pt-3 border-t border-forest/10 flex items-center justify-between phone:flex-col phone:items-stretch phone:gap-2.5">
          <div className="space-y-1.5">
            <Skeleton className="h-2.5 w-10" />
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-[38px] w-24 rounded-full phone:h-12 phone:flex-1" />
            <Skeleton className="h-[38px] w-16 rounded-full phone:hidden" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CardRowSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-12 hidden phone:block" />
      </div>
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-5 overflow-hidden pb-3 phone:gap-3 phone:pb-0">
        {repeat(3, (i) => (
          <TallTripCardSkeleton key={i} className="w-[85%] sm:w-[340px] min-h-[480px] phone:w-[85vw] phone:min-h-[440px]" />
        ))}
      </div>
    </section>
  );
}

/** The trip rows below the search bar on /home. */
export function HomeTripRowsSkeleton() {
  return (
    <SkeletonRegion label="Loading trips" className="space-y-10 phone:space-y-6">
      <CardRowSkeleton />
      <CardRowSkeleton />
    </SkeletonRegion>
  );
}

export function HomeSkeleton() {
  return (
    <MemberShellSkeleton label="Loading your home page">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 phone:mb-2">
            <div className="phone:hidden space-y-2">
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-10 w-full md:w-80 rounded-full phone:w-full" />
          </div>
          <div className="flex flex-wrap gap-2 mb-6 phone:mb-4">
            {['w-12', 'w-16', 'w-20', 'w-16', 'w-24'].map((w, i) => (
              <Skeleton key={i} className={`h-7 ${w} rounded-full`} />
            ))}
          </div>
          <div className="space-y-10 phone:space-y-6">
            <CardRowSkeleton />
            <CardRowSkeleton />
          </div>
        </section>
      </main>
    </MemberShellSkeleton>
  );
}

/* ── My bookings ───────────────────────────────────────────────────────────── */

function BookingCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-forest/10 p-5 sm:p-6 phone:p-4 shadow-sm">
      <div className="flex items-start gap-4 sm:gap-5">
        {/* Date tile */}
        <div className="w-14 sm:w-16 shrink-0 rounded-xl bg-sand border border-forest/10 py-2 flex flex-col items-center gap-1.5">
          <Skeleton className="h-2.5 w-7" />
          <Skeleton className="h-6 w-8" />
          <Skeleton className="h-2.5 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 phone:flex-col-reverse phone:gap-1.5">
            <Skeleton className="h-6 w-3/5 phone:w-4/5" />
            <Skeleton className="h-5 w-24 rounded-full shrink-0" />
          </div>
          <Skeleton className="mt-2 h-3 w-2/3" />
          <div className="mt-4 pt-3 phone:mt-3 border-t border-forest/10 flex items-end justify-between gap-3">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The booking cards list on /my-bookings. */
export function BookingCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading your bookings" className="space-y-4">
      {repeat(count, (i) => <BookingCardSkeleton key={i} />)}
    </SkeletonRegion>
  );
}

export function MyBookingsSkeleton() {
  return (
    <MemberShellSkeleton label="Loading your bookings">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">
        <div className="bg-forest rounded-2xl p-6 sm:p-8 phone:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2.5">
              <Skeleton tone="dark" className="h-3 w-40" />
              <Skeleton tone="dark" className="h-9 w-56" />
              <Skeleton tone="dark" className="h-4 w-52" />
            </div>
            <Skeleton tone="dark" className="h-10 w-40 rounded-full" />
          </div>
        </div>
        <div className="flex gap-1 bg-white rounded-2xl p-1 border border-forest/10 w-fit shadow-sm phone:grid phone:w-full phone:grid-cols-3">
          {repeat(3, (i) => <Skeleton key={i} className="h-8 w-28 rounded-xl phone:w-full" />)}
        </div>
        <div className="space-y-4">
          {repeat(3, (i) => <BookingCardSkeleton key={i} />)}
        </div>
      </main>
    </MemberShellSkeleton>
  );
}

/* ── Profile ───────────────────────────────────────────────────────────────── */

/** Rows inside the "Recent bookings" card on /profile. */
export function RecentBookingRowsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading recent bookings">
      <ul className="divide-y divide-forest/10">
        {repeat(count, (i) => (
          <li key={i} className="flex items-center gap-4 px-5 sm:px-6 py-3.5">
            <div className="flex-1 min-w-0 space-y-1.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full shrink-0" />
            <Skeleton className="h-3.5 w-3.5 rounded shrink-0" />
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

export function ProfileSkeleton() {
  return (
    <MemberShellSkeleton label="Loading your profile">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 phone:px-4 phone:pb-4 phone:pt-0 phone:space-y-6">
        <section className="bleed bg-forest rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5 phone:flex-row phone:items-center phone:gap-4 phone:px-4 phone:pb-6 phone:pt-2">
          <Skeleton tone="dark" className="w-16 h-16 rounded-2xl shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton tone="dark" className="h-7 w-48" />
            <Skeleton tone="dark" className="h-4 w-56 max-w-full" />
            <Skeleton tone="dark" className="h-3 w-32" />
          </div>
          <Skeleton tone="dark" className="h-8 w-28 rounded-full phone:hidden" />
        </section>
        <div className="grid grid-cols-2 sm:grid-cols-4 bg-white rounded-2xl border border-forest/10 divide-x divide-y sm:divide-y-0 divide-forest/10 overflow-hidden">
          {repeat(4, (i) => (
            <div key={i} className="p-5 phone:px-4 phone:py-3 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-10" />
            </div>
          ))}
        </div>
        <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-forest/10">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3 w-14" />
          </div>
          <ul className="divide-y divide-forest/10">
            {repeat(3, (i) => (
              <li key={i} className="flex items-center gap-4 px-5 sm:px-6 py-3.5">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-5 w-20 rounded-full shrink-0" />
              </li>
            ))}
          </ul>
        </section>
      </main>
    </MemberShellSkeleton>
  );
}

/* ── Settings ──────────────────────────────────────────────────────────────── */

function FieldSkeleton() {
  return (
    <div className="space-y-1.5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
  );
}

function SettingsCardSkeleton({ titleWidth, children }: { titleWidth: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
      <div className="px-6 pt-6 phone:px-4 phone:pt-4">
        <Skeleton className={`h-5 ${titleWidth}`} />
      </div>
      <div className="p-6 pt-4 space-y-4 phone:p-4 phone:pt-3">{children}</div>
    </section>
  );
}

export function SettingsSkeleton() {
  return (
    <MemberShellSkeleton label="Loading your settings">
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">
        <Skeleton className="h-9 w-36 phone:hidden" />
        <SettingsCardSkeleton titleWidth="w-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-9 w-28 rounded-full phone:w-full phone:h-12" />
          </div>
        </SettingsCardSkeleton>
        <SettingsCardSkeleton titleWidth="w-40">
          {repeat(3, (i) => <FieldSkeleton key={i} />)}
          <div className="flex items-center justify-between gap-3 phone:flex-col phone:items-start phone:gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-9 w-36 rounded-full phone:w-full phone:h-12" />
          </div>
        </SettingsCardSkeleton>
        <SettingsCardSkeleton titleWidth="w-32">
          {repeat(2, (i) => (
            <div key={i} className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <Skeleton className="h-[22px] w-10 rounded-full shrink-0" />
            </div>
          ))}
        </SettingsCardSkeleton>
      </main>
    </MemberShellSkeleton>
  );
}

/* ── Notifications ─────────────────────────────────────────────────────────── */

/** The notification list card on /notifications. */
export function NotificationListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading notifications">
      <ul className="bleed bg-white rounded-2xl border border-forest/10 divide-y divide-forest/10 overflow-hidden">
        {repeat(count, (i) => (
          <li key={i} className="flex items-start gap-4 p-4 sm:p-5 phone:gap-3 phone:p-4">
            <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-12 shrink-0" />
              </div>
              <SkeletonText lines={2} className="mt-2" />
              <div className="mt-3 flex items-center justify-between gap-3 phone:mt-1.5 phone:justify-end">
                <Skeleton className="h-3 w-16 phone:hidden" />
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

export function NotificationsSkeleton() {
  return (
    <MemberShellSkeleton label="Loading notifications">
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6 phone:p-4 phone:space-y-3">
        <div className="space-y-2">
          <Skeleton className="h-9 w-48 phone:hidden" />
          <Skeleton className="h-3 w-28" />
        </div>
        <div className="flex gap-1 bg-white p-1 rounded-full border border-forest/10 w-fit max-w-full">
          {repeat(4, (i) => <Skeleton key={i} className="h-8 w-20 rounded-full shrink-0" />)}
        </div>
        <NotificationListSkeleton />
      </main>
    </MemberShellSkeleton>
  );
}

/* ── Saved ─────────────────────────────────────────────────────────────────── */

function SavedCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden shadow-sm flex flex-col justify-between">
      <div>
        <Skeleton className="h-48 phone:h-44 rounded-none" />
        <div className="p-5 space-y-3 phone:p-4 phone:space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-5 w-4/5" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </div>
      <div className="p-5 pt-4 phone:px-4 phone:py-3 border-t border-forest/10 flex items-center justify-between gap-2 phone:flex-col phone:items-stretch phone:gap-2.5">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="h-9 w-28 rounded-full phone:h-12 phone:w-full" />
      </div>
    </div>
  );
}

/** The saved-trip grid on /saved. */
export function SavedGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading saved trips" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 phone:grid-cols-1 phone:gap-4">
      {repeat(count, (i) => <SavedCardSkeleton key={i} />)}
    </SkeletonRegion>
  );
}

export function SavedSkeleton() {
  return (
    <MemberShellSkeleton label="Loading saved trips">
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8 phone:p-4 phone:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:hidden">
          <div className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-40 rounded-full" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 phone:grid-cols-1 phone:gap-4">
          {repeat(3, (i) => <SavedCardSkeleton key={i} />)}
        </div>
      </main>
    </MemberShellSkeleton>
  );
}

/* ── Support ───────────────────────────────────────────────────────────────── */

/** "Your Support Tickets" list on /support. */
export function SupportTicketsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <SkeletonRegion label="Loading your support tickets" className="space-y-2.5">
      {repeat(count, (i) => (
        <div key={i} className="p-3.5 rounded-2xl bg-sand/60 border border-forest/10 space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
          <SkeletonText lines={2} />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** The green cancellation-policy card on /support. */
export function SupportPolicySkeleton() {
  return (
    <SkeletonRegion label="Loading cancellation policy" className="bg-forest rounded-2xl p-6 phone:p-4 space-y-3 shadow-sm">
      <Skeleton tone="dark" className="h-3.5 w-52" />
      <SkeletonText tone="dark" lines={3} />
      <div className="pt-3 border-t border-white/15 flex flex-wrap gap-4">
        <Skeleton tone="dark" className="h-3.5 w-28" />
        <Skeleton tone="dark" className="h-3.5 w-36" />
      </div>
    </SkeletonRegion>
  );
}

export function SupportSkeleton() {
  return (
    <MemberShellSkeleton label="Loading help and support">
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8 phone:p-4">
        <div className="phone:hidden space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 phone:gap-6">
          <div className="lg:col-span-7 space-y-6 phone:space-y-4">
            <Skeleton className="h-11 w-full rounded-2xl" />
            <div className="space-y-3">
              {repeat(5, (i) => (
                <div key={i} className="bg-white rounded-2xl border border-forest/10 p-5 phone:p-4 shadow-sm flex items-center justify-between gap-4">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-4 w-4 rounded" />
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 space-y-6 phone:space-y-4">
            <div className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-4">
              <Skeleton className="h-5 w-40" />
              {repeat(3, (i) => <FieldSkeleton key={i} />)}
              <Skeleton className="h-11 w-full rounded-full" />
            </div>
          </div>
        </div>
      </main>
    </MemberShellSkeleton>
  );
}
