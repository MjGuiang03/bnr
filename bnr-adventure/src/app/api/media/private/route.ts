// Opens a payment receipt from the private R2 bucket (ADR-026).
// Checks access, then redirects to a signed link that expires after 60 seconds.
import { NextRequest, NextResponse } from 'next/server';
import { isStaff } from '@/backend/auth/session';
import { getSession } from '@/backend/auth/currentSession';
import { createR2PresignedReadUrl, isR2PrivateConfigured } from '@/backend/services/r2';
import { isReceiptKey, receiptKeyPrefix } from '@/backend/services/receipts';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Log in to view this file.' }, { status: 401, headers: NO_STORE });

  const key = request.nextUrl.searchParams.get('key');
  if (!isReceiptKey(key)) return NextResponse.json({ error: 'File not found.' }, { status: 404, headers: NO_STORE });

  // Staff see all receipts. A traveler sees only the receipts they uploaded.
  if (!isStaff(session) && !key.startsWith(receiptKeyPrefix(session.id))) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 403, headers: NO_STORE });
  }
  if (!isR2PrivateConfigured()) {
    return NextResponse.json({ error: 'Private receipt storage is not configured.' }, { status: 503, headers: NO_STORE });
  }

  try {
    const url = await createR2PresignedReadUrl(key, 60);
    return NextResponse.redirect(url, { status: 302, headers: NO_STORE });
  } catch (error) {
    console.error('Private media read error:', error);
    return NextResponse.json({ error: 'We couldn’t open this file. Try again.' }, { status: 500, headers: NO_STORE });
  }
}
