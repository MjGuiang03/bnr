import { MapPin } from 'lucide-react';
import type { PickupPoint } from '@/shared/types';

// Where joiners meet the group, as set by the admin on the trip.
export default function PickupPointsList({ points, className = '' }: { points?: PickupPoint[]; className?: string }) {
  if (!points?.length) return null;
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {points.map((pt, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-ink/85">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-clay" />
          <div className="min-w-0">
            <p>
              <span className="font-medium text-forest">{pt.place}</span>
              {pt.time && <span className="text-muted"> · {pt.time}</span>}
            </p>
            {pt.notes && <p className="text-xs text-muted">{pt.notes}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
