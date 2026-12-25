'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';

type Doc = 'privacy' | 'terms';
const TITLES: Record<Doc, string> = { privacy: 'Privacy Policy', terms: 'Terms of Service' };

// The dialog and the legal text download when a link is pointed at, focused or tapped, not with the page.
const loadDialog = () => import('./LegalDialog');
const LegalDialog = dynamic(loadDialog, { ssr: false });
const preload = () => void loadDialog();

/** A link-styled button that opens the Privacy Policy or Terms in a modal. */
export function LegalLink({ doc, className, children }: { doc: Doc; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} onPointerEnter={preload} onFocus={preload} className={className}>
        {children ?? TITLES[doc]}
      </button>
      {open && <LegalDialog doc={doc} title={TITLES[doc]} onClose={close} />}
    </>
  );
}
