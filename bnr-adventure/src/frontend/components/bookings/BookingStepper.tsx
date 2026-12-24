import { Check } from 'lucide-react';

export const BOOKING_STEPS = ['Trip details', 'Payment', 'Verification'] as const;

/** The three booking steps. Steps before `current` show a check; later ones stay grey. */
export default function BookingStepper({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="mb-6 flex items-center" aria-label="Booking steps">
      {BOOKING_STEPS.map((label, idx) => {
        const done = idx < current;
        const active = idx === current;
        return (
          <li key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold tabular-nums ${
                  active ? 'bg-forest text-white' : done ? 'bg-moss text-forest' : 'bg-forest/10 text-muted'
                }`}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="w-3.5 h-3.5" aria-label={`${label}, done`} /> : idx + 1}
              </span>
              <span
                className={`text-sm font-semibold ${
                  active ? 'text-forest' : done ? 'text-forest/70 hidden sm:inline' : 'text-muted hidden sm:inline'
                }`}
              >
                {label}
              </span>
            </div>
            {idx < BOOKING_STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-3 rounded-full ${done ? 'bg-forest/40' : 'bg-forest/10'}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
