import { Check, X } from 'lucide-react';

/** Live "passwords match" line under the confirm field. */
export default function PasswordMatch({ password, confirm }: { password: string; confirm: string }) {
  if (!confirm) return null;
  const ok = password === confirm;
  return (
    <p aria-live="polite" {...(!ok ? { 'data-field-error': '' } : {})} className={`mt-1.5 flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-700' : 'text-rose-600'}`}>
      {ok ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : <X className="h-3.5 w-3.5" strokeWidth={2.5} />}
      {ok ? 'Passwords match' : 'Passwords do not match'}
    </p>
  );
}
