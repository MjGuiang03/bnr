import Link from 'next/link';
import { Mountain, ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4 text-[#1b241e]">
      <div className="max-w-md w-full bg-white rounded-[32px] p-8 sm:p-10 border border-[#183a2b]/15 text-center shadow-lg font-manrope">
        {/* Mountain Emblem */}
        <div className="w-16 h-16 rounded-full bg-[#183a2b] text-[#d7dfc8] flex items-center justify-center mx-auto mb-6 shadow-sm">
          <Compass className="w-8 h-8 animate-spin" style={{ animationDuration: '12s' }} />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c56a43]/10 text-[#c56a43] text-[11px] font-bold uppercase tracking-wider mb-3">
          Off Trail · 404
        </div>

        <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mb-2">
          Ridge Not Found
        </h1>

        <p className="text-xs sm:text-sm text-[#667068] leading-relaxed mb-8">
          The trail you are looking for has either been rerouted, expired, or does not exist on this archipelago map.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-all shadow-md"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Base Camp
          </Link>

          <Link
            href="/adventures"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#183a2b]/20 text-[#183a2b] text-xs font-bold uppercase tracking-wider hover:bg-[#183a2b]/5 transition-colors"
          >
            <Mountain className="w-3.5 h-3.5" />
            Discover Open Expeditions
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-[#183a2b]/10">
          <span className="text-[10px] text-[#667068] uppercase tracking-widest font-bold">
            Biyahe Ni Ray — Leave No Trace
          </span>
        </div>
      </div>
    </div>
  );
}
