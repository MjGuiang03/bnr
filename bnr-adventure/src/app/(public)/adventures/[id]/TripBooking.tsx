'use client';

// The trip page's booking: the "Book now" buttons and the booking dialog. The rest of the page is
// rendered on the server (TripDetails). The form's code loads on first use: when a visitor points at
// or tabs to a "Book now" button, or the dialog opens (also on load with ?book=1, e.g. "Book now" on
// the home screen or after logging in from the landing page).
import { createContext, useCallback, useContext, useState } from 'react';
import dynamic from 'next/dynamic';
import Dialog from '@/frontend/components/ui/Dialog';
import { usePhone } from '@/frontend/hooks/usePhone';
import { useUrlSearch } from '@/frontend/hooks/useUrlSearch';
import type { Adventure, DepartureBatch } from '@/shared/types';

const loadBookingForm = () => import('@/frontend/components/bookings/BookingForm');
const preloadBookingForm = () => void loadBookingForm();
const BookingForm = dynamic(loadBookingForm, {
  loading: () => (
    <div role="status" aria-label="Loading the booking form" className="grid min-h-[320px] place-items-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-forest/20 border-t-forest" />
    </div>
  ),
});

const OpenBooking = createContext<() => void>(() => {});

export function TripBookingProvider({
  adventure,
  departures,
  children,
}: {
  adventure: Adventure;
  /** The departures the server already read, so the form shows its dates at once. */
  departures?: DepartureBatch[];
  children: React.ReactNode;
}) {
  const phone = usePhone();
  // Opens on load when the URL has ?book=1. Read once, without an effect: the server render has no
  // URL (null), so the dialog opens right after the page loads.
  const urlSearch = useUrlSearch();
  const linked = urlSearch !== null && new URLSearchParams(urlSearch).get('book') === '1';
  const [picked, setPicked] = useState<boolean>(); // undefined until a button or close: follow the link
  const open = picked ?? linked;

  const openBooking = useCallback(() => setPicked(true), []);
  const closeBooking = () => {
    setPicked(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('book')) {
      url.searchParams.delete('book');
      window.history.replaceState(null, '', url.toString());
    }
  };

  return (
    <OpenBooking.Provider value={openBooking}>
      {children}
      {/* Booking form in a modal; the details page stays visible, blurred, behind it */}
      <Dialog
        open={open}
        onClose={closeBooking}
        title={`Book ${adventure.title}`}
        description={`${adventure.location} · ₱${adventure.price.toLocaleString('en-PH')} per joiner`}
        size="md"
        dismissible={phone}
        blurBackdrop
        hideScrollbar
      >
        <BookingForm adventure={adventure} initialDepartures={departures} />
      </Dialog>
    </OpenBooking.Provider>
  );
}

/** A button that opens the booking dialog. */
export function BookButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const openBooking = useContext(OpenBooking);
  return (
    <button
      type="button"
      onClick={openBooking}
      onPointerEnter={preloadBookingForm}
      onFocus={preloadBookingForm}
      className={className}
    >
      {children}
    </button>
  );
}
