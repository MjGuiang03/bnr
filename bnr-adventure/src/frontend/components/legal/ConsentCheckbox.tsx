import FieldError from '@/frontend/components/ui/FieldError';
import { LegalLink } from './LegalModal';

// Sign-up consent required by the Data Privacy Act. Pair with useFormValidation's 'acceptPrivacy' field.
export default function ConsentCheckbox({
  checked,
  onChange,
  field,
  error,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  field: Record<string, unknown>;
  error: { id: string; message?: string };
}) {
  return (
    <div>
      <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          {...field}
          className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
        />
        <span>
          I agree to the{' '}
          <LegalLink doc="terms" className="font-semibold text-forest underline underline-offset-2" />{' '}
          and{' '}
          <LegalLink doc="privacy" className="font-semibold text-forest underline underline-offset-2" />, and I
          consent to Biyahe ni Ray using my details to handle my bookings and keep me safe on trips.
        </span>
      </label>
      <FieldError {...error} />
    </div>
  );
}
