'use client';

import { CheckCircle2 } from 'lucide-react';
import Dialog from './Dialog';

interface SuccessDialogProps {
  open: boolean;
  onClose: () => void;
  /** Short headline, e.g. "Slot reserved". */
  title: string;
  message: React.ReactNode;
  /** Label / value rows summarising what just happened. */
  details?: { label: string; value: React.ReactNode }[];
  /** The next step. Shown as the main button. */
  primary: { label: string; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
}

/** Confirms a finished action and points to the next step. Built on Dialog (bottom sheet on phones). */
export default function SuccessDialog({ open, onClose, title, message, details, primary, secondary }: SuccessDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              className="px-5 py-2.5 rounded-full border border-forest/20 text-sm font-semibold text-forest hover:bg-forest/5"
            >
              {secondary.label}
            </button>
          )}
          <button
            type="button"
            onClick={primary.onClick}
            autoFocus
            className="px-5 py-2.5 rounded-full bg-forest hover:bg-forest-deep text-sm font-semibold text-white"
          >
            {primary.label}
          </button>
        </div>
      }
    >
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-emerald-50 grid place-items-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" aria-hidden="true" />
        </div>
        <p className="text-sm text-forest/80 leading-relaxed">{message}</p>
      </div>
      {details && details.length > 0 && (
        <dl className="mt-4 rounded-2xl bg-sand/60 border border-forest/10 divide-y divide-forest/10 text-sm">
          {details.map((d) => (
            <div key={d.label} className="flex justify-between gap-4 px-4 py-2.5">
              <dt className="text-muted">{d.label}</dt>
              <dd className="font-semibold text-forest text-right">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Dialog>
  );
}
