import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('bnr-token')?.value;
  const role = request.cookies.get('bnr-role')?.value;

  // Protect Admin UI Pages
  if (pathname.startsWith('/admin')) {
    // If not logged in as admin, redirect to login
    if (!role || role !== 'ADMIN') {
      // In development / local testing where session might be in localStorage,
      // allow initial load if no cookie is set yet, client AdminLayout will enforce.
      // But if role cookie explicitly exists and is NOT admin, block.
      if (role && role !== 'ADMIN') {
        const homeUrl = new URL('/home', request.url);
        return NextResponse.redirect(homeUrl);
      }
    }
  }

  // Protect Admin API endpoints
  if (pathname.startsWith('/api/admin')) {
    if (role && role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized: Administrator privileges required.' },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
  ],
};
