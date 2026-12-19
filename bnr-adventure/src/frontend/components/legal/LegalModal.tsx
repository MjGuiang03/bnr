'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { PrivacyText, TermsText, LEGAL_UPDATED } from './LegalText';

type Doc = 'privacy' | 'terms';
const TITLES: Record<Doc, string> = { privacy: 'Privacy Policy', terms: 'Terms of Service' };

/** A link-styled button that opens the Privacy Policy or Terms in a modal. */
export function LegalLink({ doc, className, children }: { doc: Doc; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? TITLES[doc]}
      </button>
      {open && <LegalModal doc={doc} onClose={() => setOpen(false)} />}
    </>
  );
}

function LegalModal({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Portal: the sign-up side panel is transformed, which would trap a fixed child inside it.
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 font-manrope phone:items-end phone:p-0" role="dialog" aria-modal="true" aria-labelledby="legal-title">
      <div className="absolute inset-0 bg-forest-night/60" onClick={onClose} />
      <div className="relative flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-2xl bg-sand shadow-xl phone:max-h-[90dvh] phone:rounded-b-none phone:rounded-t-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-forest/10 px-6 py-5 phone:px-4 phone:py-4">
          <div>
            <h2 id="legal-title" className="font-display text-2xl font-medium tracking-tight text-forest">{TITLES[doc]}</h2>
            <p className="mt-1 text-xs text-muted">Last updated {LEGAL_UPDATED}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="tap grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:bg-forest/5 hover:text-forest">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-sm leading-relaxed text-ink space-y-4 phone:px-4 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-forest [&_h2]:pt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-forest [&_a]:underline [&_a]:underline-offset-2">
          {doc === 'privacy' ? <PrivacyText /> : <TermsText />}
        </div>
      </div>
    </div>,
    document.body
  );
}
