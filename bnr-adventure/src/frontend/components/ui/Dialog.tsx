'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { isPhone, prefersReducedMotion } from '@/frontend/hooks/usePhone';
import { useSheetDrag } from '@/frontend/hooks/useSheetDrag';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Close on backdrop click. Turn off while a form has unsaved input. */
  dismissible?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Blur the page behind the dialog. */
  blurBackdrop?: boolean;
  /** Body still scrolls, but without a visible scrollbar. */
  hideScrollbar?: boolean;
}

const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-3xl' };

// Counted, because one dialog can open while another is still sliding away.
let openDialogs = 0;
const lockScroll = () => {
  openDialogs += 1;
  document.body.style.overflow = 'hidden';
};
const unlockScroll = () => {
  openDialogs = Math.max(0, openDialogs - 1);
  if (!openDialogs) document.body.style.overflow = '';
};

/**
 * Native <dialog> with showModal(): Escape, focus containment and an inert page come from the browser.
 * Phone (≤768px): bottom sheet with a drag handle; slides up, swipes down to close. Larger: centred card.
 * One scroll area, footer stays visible. In a form, give the button row `sheet-actions` to pin it too.
 */
export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  size = 'md',
  blurBackdrop = false,
  hideScrollbar = false,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const locked = useRef(false);
  const titleId = useId();
  const descId = useId();

  // Keep the last content on screen while the sheet slides away; parents often clear it as they close.
  const [mounted, setMounted] = useState(open);
  const shown = useRef({ title, description, children, footer });
  if (open) shown.current = { title, description, children, footer };
  const view = shown.current;

  useSheetDrag(ref, onClose, { enabled: open, firm: !dismissible });

  const releaseScroll = () => {
    if (!locked.current) return;
    locked.current = false;
    unlockScroll();
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (open) {
      setMounted(true);
      el.style.transform = '';
      if (!el.open) el.showModal();
      if (!locked.current) {
        locked.current = true;
        lockScroll();
      }
      return;
    }

    if (!el.open) return;
    if (!isPhone() || prefersReducedMotion()) {
      el.close();
      return;
    }
    el.classList.add('is-closing');
    const exit = el.animate([{ transform: getComputedStyle(el).transform }, { transform: 'translateY(100%)' }], {
      duration: 220,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });
    exit.onfinish = () => {
      el.close();
      exit.cancel();
    };
    return () => {
      // Reopened (or removed) mid-exit.
      exit.cancel();
      el.classList.remove('is-closing');
    };
  }, [open]);

  useEffect(() => releaseScroll, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={view.description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        const el = ref.current;
        if (!el || el.open) return;
        el.classList.remove('is-closing');
        el.style.transform = '';
        releaseScroll();
        setMounted(false);
      }}
      onClick={(e) => {
        if (dismissible && e.target === ref.current) onClose();
      }}
      className={`bnr-dialog ${blurBackdrop ? 'bnr-dialog--blur' : ''} m-0 mt-auto sm:m-auto w-full max-w-none ${widths[size]} max-h-[92dvh] sm:max-h-[85dvh] overflow-hidden p-0 bg-sand-light text-forest rounded-t-3xl sm:rounded-2xl border border-forest/15 shadow-sm font-manrope phone:mx-0 phone:mb-0 phone:mt-auto phone:max-w-none phone:max-h-[92dvh] phone:rounded-b-none phone:rounded-t-3xl phone:border-0`}
    >
      {(open || mounted) && (
        <div className="flex max-h-[inherit] flex-col">{/* only the body below scrolls; the dialog itself never shows a scrollbar */}
          <span aria-hidden="true" className="sheet-handle" />
          <header className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-3 border-b border-forest/10 phone:px-4 phone:pt-1">
            <div className="min-w-0 phone:self-center">
              <h2 id={titleId} className="font-display text-xl font-semibold">{view.title}</h2>
              {view.description && <p id={descId} className="mt-1 text-sm text-muted break-words">{view.description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="shrink-0 grid h-9 w-9 place-items-center rounded-full bg-sand hover:bg-forest/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
            >
              <X className="h-4 w-4 phone:h-5 phone:w-5" />
            </button>
          </header>
          {view.children && (
            <div
              className={`sheet-body flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 phone:px-4 phone:py-4 ${
                hideScrollbar ? '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : ''
              }`}
            >
              {view.children}
            </div>
          )}
          {view.footer && (
            <footer className="px-5 sm:px-6 py-4 border-t border-forest/10 pb-[max(1rem,env(safe-area-inset-bottom))] phone:px-4 phone:pt-3">
              {view.footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
