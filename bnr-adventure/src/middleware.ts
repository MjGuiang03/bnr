import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { readSession } from '@/backend/auth/session';

// Admin pages need a valid, signed admin session. Member pages are for travelers: an admin who opens
// one goes to the admin side instead. API routes check the session themselves.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request);

  if (!pathname.startsWith('/admin')) {
    // Member page: signed-out visitors are handled by the page itself (it opens the login panel).
    if (session?.role === 'ADMIN') {
      const target = pathname === '/notifications' ? '/admin/notifications' : '/admin';
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    const login = new URL('/login', request.url);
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
