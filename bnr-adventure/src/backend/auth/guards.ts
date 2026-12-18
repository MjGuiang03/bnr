// Small helpers so REST routes read the session the same way the RPC endpoint does.
import { NextRequest, NextResponse } from 'next/server';
import { isStaff, isAdmin, type Session } from '@/backend/auth/session';
import { getSession } from '@/backend/auth/currentSession';
import { getBookingById } from '@/backend/data';

export const deny = (message: string, status = 403) => NextResponse.json({ error: message }, { status });

export async function requireUser(req: NextRequest): Promise<Session | NextResponse> {
  const s = await getSession(req);
  return s ?? deny('Log in to continue.', 401);
}

export async function requireAdmin(req: NextRequest): Promise<Session | NextResponse> {
  const s = await getSession(req);
  if (!s) return deny('Log in to continue.', 401);
  return isAdmin(s) ? s : deny('Administrator access required.');
}

/** The booking, if the session owns it or is staff. */
export async function requireOwnBooking(req: NextRequest, bookingId: string) {
  const s = await getSession(req);
  if (!s) return { error: deny('Log in to continue.', 401) } as const;
  const booking = await getBookingById(bookingId);
  if (!booking) return { error: deny('Booking not found.', 404) } as const;
  if (booking.userId !== s.id && !isStaff(s)) return { error: deny('Not allowed.') } as const;
  return { session: s, booking } as const;
}
