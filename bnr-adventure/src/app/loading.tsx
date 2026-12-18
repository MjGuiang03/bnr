import { Mountain } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4">
      <div className="text-center font-manrope">
        <div className="w-14 h-14 rounded-full bg-forest flex items-center justify-center mx-auto mb-4 shadow-sm">
          <Mountain className="w-7 h-7 text-moss" />
        </div>
        <p className="text-xs font-semibold text-forest">
          Navigating Trail...
        </p>
      </div>
    </div>
  );
}
