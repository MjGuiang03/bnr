import { Check, Circle } from 'lucide-react';
import { PASSWORD_RULES } from '@/shared/validation';

/** Live checklist: each rule turns green as the password meets it. */
export default function PasswordChecklist({ value }: { value: string }) {
  if (!value) return null;
  const met = PASSWORD_RULES.filter((r) => r.test(value)).length;
  return (
    <div className="mt-2" aria-live="polite" {...(met < PASSWORD_RULES.length ? { 'data-field-error': '' } : {})}>
      <div className="flex gap-1" aria-hidden>
        {PASSWORD_RULES.map((_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < met ? (met === PASSWORD_RULES.length ? 'bg-emerald-500' : 'bg-amber-400') : 'bg-forest/10'}`} />
        ))}
      </div>
      <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(value);
          return (
            <li key={r.label} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-700' : 'text-muted'}`}>
              {ok ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} /> : <Circle className="h-3 w-3 shrink-0 opacity-50" />}
              <span>{r.label}</span>
              <span className="sr-only">{ok ? ' (done)' : ' (needed)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
