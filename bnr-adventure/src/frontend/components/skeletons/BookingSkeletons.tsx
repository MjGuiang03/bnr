import { Skeleton, SkeletonRegion, SkeletonText, repeat } from '@/frontend/components/ui/Skeleton';

/*
 * Skeletons for one booking: the voucher, the payment page and the trip-prep page.
 * Class names copy the real pages so nothing shifts when the booking arrives.
 */

/** /bookings/[id]: the voucher card. */
export function VoucherSkeleton() {
  return (
    <SkeletonRegion label="Loading your booking" className="min-h-screen bg-sand py-5 px-4 sm:px-6 lg:px-8 phone:px-4 phone:pb-4 phone:pt-0">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-3 phone:hidden">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-32 rounded-full" />
        </div>
        <div className="bleed bg-white rounded-2xl border border-forest/15 shadow-sm overflow-hidden">
          {/* Green header: trip, place, status */}
          <div className="bg-forest px-5 py-4 sm:px-6 sm:py-5 phone:px-4 phone:pb-5 phone:pt-2">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton tone="dark" className="h-3 w-24" />
                <Skeleton tone="dark" className="h-7 w-3/4" />
                <Skeleton tone="dark" className="h-3 w-40" />
              </div>
              <Skeleton tone="dark" className="h-6 w-28 rounded-full shrink-0" />
            </div>
          </div>
          <div className="px-5 py-4 sm:px-6 sm:py-5 space-y-5 phone:px-4 phone:py-4 phone:space-y-4">
            {/* Key facts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 pb-4 border-b border-forest/10">
              {repeat(4, (i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
            {/* Before your trip */}
            <section>
              <Skeleton className="h-5 w-32 mb-2" />
              <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/15">
                {repeat(2, (i) => (
                  <li key={i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5">
                    <div className="flex items-start gap-3 flex-1">
                      <Skeleton className="w-5 h-5 rounded-full shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56 max-w-full" />
                      </div>
                    </div>
                    <Skeleton className="h-7 w-28 rounded-full shrink-0 phone:w-full phone:h-10" />
                  </li>
                ))}
              </ul>
            </section>
            {/* Joiners */}
            <section>
              <Skeleton className="h-5 w-20 mb-2" />
              <div className="grid sm:grid-cols-2 gap-2">
                {repeat(2, (i) => (
                  <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-sand/50">
                    <Skeleton className="w-6 h-6 rounded-full shrink-0" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                ))}
              </div>
            </section>
            {/* Included */}
            <section>
              <Skeleton className="h-5 w-20 mb-2" />
              <div className="grid sm:grid-cols-2 gap-2">
                {repeat(4, (i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="w-4 h-4 rounded-full shrink-0" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                ))}
              </div>
            </section>
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** Account name + number card in "Step 1" of the payment form, while settings load. */
export function PaymentAccountSkeleton() {
  return (
    <SkeletonRegion label="Loading payment details" className="space-y-3">
      <div className="flex gap-1 rounded-full bg-forest/[0.06] p-1">
        {repeat(3, (i) => <Skeleton key={i} className="h-9 flex-1 rounded-full" />)}
      </div>
      <div className="rounded-2xl border border-forest/15 bg-white divide-y divide-forest/10">
        <div className="px-4 py-3 space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-8 w-16 rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** /bookings/[id]/payment: summary on the left, payment form on the right. */
export function PaymentSkeleton() {
  return (
    <SkeletonRegion label="Loading payment details" className="min-h-screen bg-sand font-manrope py-8 px-4 sm:px-6 lg:px-8 phone:px-4 phone:pb-0 phone:pt-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8 phone:hidden">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-7 w-48 rounded-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 phone:gap-4">
          {/* Left: reservation summary */}
          <div className="lg:col-span-5 space-y-6 phone:space-y-4">
            <div className="bg-sand-light border border-forest/15 rounded-2xl p-6 phone:p-4 shadow-sm">
              <Skeleton className="h-3 w-28 mb-2" />
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2 mb-4" />
              <Skeleton className="h-14 w-full rounded-xl mb-6" />
              <Skeleton className="h-3 w-28 mb-2" />
              <div className="grid grid-cols-2 gap-2 mb-6">
                {repeat(2, (i) => <Skeleton key={i} className="h-[88px] rounded-2xl" />)}
              </div>
              <div className="border-t border-forest/10 pt-4 space-y-2.5">
                {repeat(2, (i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-forest/10">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
            </div>
            <div className="bg-forest rounded-2xl p-6 phone:p-4 shadow-sm space-y-2">
              <Skeleton tone="dark" className="h-3.5 w-40" />
              <SkeletonText tone="dark" lines={2} />
            </div>
          </div>
          {/* Right: payment method + receipt upload */}
          <div className="lg:col-span-7">
            <div className="bg-sand-light border border-forest/15 rounded-2xl p-6 sm:p-8 phone:p-4 shadow-sm space-y-6">
              <div className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-40" />
              </div>
              <div className="space-y-3">
                <div className="flex gap-1 rounded-full bg-forest/[0.06] p-1">
                  {repeat(3, (i) => <Skeleton key={i} className="h-9 flex-1 rounded-full" />)}
                </div>
                <Skeleton className="h-[136px] w-full rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-48" />
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-12 w-full rounded-full phone:hidden" />
            </div>
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** /bookings/[id]/prep: header with progress, tabs, checklist cards. */
export function PrepSkeleton() {
  return (
    <SkeletonRegion label="Loading trip preparation" className="min-h-screen bg-sand font-manrope py-8 px-4 sm:px-6 lg:px-8 phone:px-4 phone:py-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="phone:hidden flex items-center justify-between">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-48 rounded-full" />
        </div>
        <div className="bg-sand-light border border-forest/15 rounded-2xl p-6 sm:p-8 phone:p-4 shadow-sm">
          <Skeleton className="h-3 w-32 mb-2" />
          <Skeleton className="h-8 w-3/5" />
          <Skeleton className="h-3.5 w-4/5 mt-2" />
          <div className="mt-6 pt-5 phone:mt-4 phone:pt-4 border-t border-forest/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-2 w-64 rounded-full phone:w-full" />
            </div>
            <Skeleton className="h-7 w-44 rounded-full" />
          </div>
        </div>
        <div className="flex gap-2 border-b border-forest/15 pb-2">
          {repeat(3, (i) => <Skeleton key={i} className="h-10 w-32 rounded-2xl shrink-0" />)}
        </div>
        <div className="space-y-6">
          {repeat(2, (c) => (
            <div key={c} className="bg-white rounded-2xl border border-forest/10 p-6 phone:p-4 shadow-sm space-y-3">
              <div className="pb-2 border-b border-forest/10">
                <Skeleton className="h-5 w-40" />
              </div>
              <div className="space-y-2">
                {repeat(3, (i) => (
                  <div key={i} className="p-3.5 rounded-2xl border border-forest/10 flex items-start gap-3">
                    <Skeleton className="w-5 h-5 rounded shrink-0" />
                    <Skeleton className="h-3.5 w-3/4 mt-0.5" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}
