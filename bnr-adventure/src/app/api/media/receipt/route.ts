// Shows one payment receipt image (ADR-026). Receipt lists send only this URL (receiptViewUrl in
// src/backend/services/receipts.ts), never the image, so a page of receipts stays small.
// Staff can open every receipt. A traveler can open only the receipts of their own bookings.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/backend/db/prisma';
import { isStaff } from '@/backend/auth/session';
import { getSession } from '@/backend/auth/currentSession';
import { createR2PresignedReadUrl, isR2PrivateConfigured } from '@/backend/services/r2';
import { isReceiptKey } from '@/backend/services/receipts';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return fail('Log in to view this file.', 401);

  const id = request.nextUrl.searchParams.get('id') ?? '';
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return fail('File not found.', 404);

  const receipt = await prisma.paymentReceipt.findUnique({
    where: { id },
    select: { userId: true, r2Key: true, receiptUrl: true },
  });
  if (!receipt) return fail('File not found.', 404);
  if (!isStaff(session) && receipt.userId !== session.id) return fail('Not allowed.', 403);

  // Private bucket: redirect to a signed link that expires after 60 seconds.
  if (receipt.r2Key && isReceiptKey(receipt.r2Key)) {
    if (!isR2PrivateConfigured()) return fail('Private receipt storage is not configured.', 503);
    try {
      const url = await createR2PresignedReadUrl(receipt.r2Key, 60);
      return NextResponse.redirect(url, { status: 302, headers: NO_STORE });
    } catch (error) {
      console.error('Receipt read error:', error);
      return fail('We couldn’t open this file. Try again.', 500);
    }
  }

  // No private bucket: the image is stored inline as a data URL (checked when it was uploaded).
  const url = receipt.receiptUrl;
  const head = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(url);
  if (head) {
    const bytes = Buffer.from(url.slice(head[0].length), 'base64');
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': head[1],
        'Content-Length': String(bytes.length),
        // A receipt image never changes once it is sent.
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  }

  // Older receipts kept a public link, or a /api/media/private link that does its own check.
  if (url.startsWith('https://') || url.startsWith('/api/media/private?')) {
    return NextResponse.redirect(new URL(url, request.url), { status: 302, headers: NO_STORE });
  }
  return fail('File not found.', 404);
}
