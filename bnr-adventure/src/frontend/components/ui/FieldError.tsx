// Inline message under a form field. Pair with useFormValidation: <FieldError {...v.errorProps('email')} />
export default function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} data-field-error aria-live="polite" className="mt-1 block text-xs font-medium text-rose-700">
      {message}
    </span>
  );
}
