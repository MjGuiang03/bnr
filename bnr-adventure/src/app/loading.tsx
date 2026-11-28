import { Mountain } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4">
      <div className="text-center font-manrope">
        <div className="w-14 h-14 rounded-full bg-[#183a2b] flex items-center justify-center mx-auto mb-4 animate-pulse shadow-md">
          <Mountain className="w-7 h-7 text-[#d7dfc8]" />
        </div>
        <p className="text-xs uppercase tracking-widest font-bold text-[#183a2b]">
          Navigating Trail...
        </p>
      </div>
    </div>
  );
}
