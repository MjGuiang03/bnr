import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { readSession } from '@/backend/auth/session';

// Admin pages need a valid, signed admin session. API routes check the session themselves.
export async function middleware(request: NextRequest) {
  const session = await readSession(request);

  if (!session) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/home', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
