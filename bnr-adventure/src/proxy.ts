import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { readSession } from '@/backend/auth/session';

// The landing page (/) is for visitors: a signed-in user goes to their own start page (ADR-035).
// Admin pages need a valid, signed admin session. Member pages are for travelers: an admin who opens
// one goes to the admin side instead. API routes check the session themselves.
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const session = await readSession(request);

  if (pathname === '/') {
    // ?auth=login|signup asks for the login panel, so it opens even with a session cookie. Pages send
    // users there when the server says their session has ended. This check only sees that the cookie
    // is signed, not that it was revoked, and sending them back would go round in a loop.
    if (session && !searchParams.has('auth')) {
      return NextResponse.redirect(new URL(session.role === 'ADMIN' ? '/admin' : '/home', request.url));
    }
    return NextResponse.next();
  }

  if (!pathname.startsWith('/admin')) {
    // Member page: signed-out visitors are handled by the page itself (it opens the login panel).
    if (session?.role === 'ADMIN') {
      const target = pathname === '/notifications' ? '/admin/notifications' : '/admin';
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    // Straight to the login panel on the landing page, which opens `next` after logging in.
    const login = new URL('/', request.url);
    login.searchParams.set('auth', 'login');
    login.searchParams.set('next', pathname);
    return NextResponse.redirect(login);
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/home', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/home',
    '/my-bookings',
    '/notifications',
    '/profile',
    '/saved',
    '/settings',
    '/support',
    '/bookings/:path*',
  ],
};
