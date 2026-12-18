import Link from 'next/link';
import { Mountain, ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4 text-ink">
      <div className="max-w-md w-full bg-white rounded-2xl p-8 sm:p-10 border border-forest/15 text-center shadow-sm font-manrope">
        {/* Mountain Emblem */}
        <div className="w-16 h-16 rounded-full bg-forest text-moss flex items-center justify-center mx-auto mb-6 shadow-sm">
          <Compass className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-clay/10 text-clay text-xs font-semibold mb-3">
          Off Trail · 404
        </div>

        <h1 className="font-display text-3xl font-semibold text-forest tracking-tight mb-2">
          Ridge not found
        </h1>

        <p className="text-xs sm:text-sm text-muted leading-relaxed mb-8">
          The trail you are looking for has either been rerouted, expired, or does not exist on this archipelago map.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Base Camp
          </Link>

          <Link
            href="/adventures"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-forest/20 text-forest text-xs font-semibold hover:bg-forest/5 transition-colors"
          >
            <Mountain className="w-3.5 h-3.5" />
            Discover open expeditions
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-forest/10">
          <span className="text-xs text-muted font-semibold">
            Biyahe Ni Ray — Leave No Trace
          </span>
        </div>
      </div>
    </div>
  );
}
