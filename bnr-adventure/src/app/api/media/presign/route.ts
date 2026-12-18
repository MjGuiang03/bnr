import { NextRequest, NextResponse } from 'next/server';
import { tooMany, MINUTE } from '@/backend/http/rateLimit';
import { createR2PresignedUploadUrl, isR2Configured, isR2PrivateConfigured } from '@/backend/services/r2';
import { receiptKeyPrefix, privateReceiptViewUrl } from '@/backend/services/receipts';
import { isAdmin } from '@/backend/auth/session';
import { getSession } from '@/backend/auth/currentSession';
import { uploadSizeError } from '@/shared/config/uploadLimits';

const ALLOWED_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Log in to upload files.' }, { status: 401 });
  const limited = await tooMany(
    [{ key: `upload:${session.id}`, limit: 30, windowSec: 10 * MINUTE }],
    'Too many uploads in a short time. Wait a few minutes and try again.'
  );
  if (limited) return limited;
  try {
    const body = await request.json();
    const { filename, contentType, folder = 'videos' } = body;
    const size = Number(body.size);
    const isReceipt = String(folder) === 'receipts';

    // Payment receipts never go to the public bucket (ADR-026).
    // Without a private bucket, the payment page falls back to an inline data URL.
    if (isReceipt ? !isR2PrivateConfigured() : !isR2Configured()) {
      return NextResponse.json(
        {
          error: isReceipt
            ? 'Private receipt storage is not configured. Add R2_PRIVATE_BUCKET_NAME to your .env file.'
            : 'Cloudflare R2 is not configured yet. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL to your .env file.',
        },
        { status: 503 }
      );
    }

    if (!filename || !contentType) {
      return NextResponse.json(
        { error: 'filename and contentType are required' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(size) || size <= 0) {
      return NextResponse.json({ error: 'size (file size in bytes) is required' }, { status: 400 });
    }
    const tooBig = uploadSizeError(String(contentType), size);
    if (tooBig) {
      return NextResponse.json({ error: tooBig }, { status: 413 });
    }

    if (!ALLOWED_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${contentType}` },
        { status: 400 }
      );
    }

    const safeName = String(filename)
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]/g, '-');
    const safeFolder = String(folder).replace(/[^a-z0-9\-_]/g, '');
    // Travelers may only upload payment receipts; everything else is admin media.
    if (!isAdmin(session) && safeFolder !== 'receipts') {
      return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
    }
    if (isReceipt) {
      // The user id in the key lets /api/media/private check ownership.
      const key = receiptKeyPrefix(session.id) + `${Date.now()}-${safeName}`;
      const presigned = await createR2PresignedUploadUrl({
        key,
        contentType,
        contentLength: size,
        private: true,
      });
      return NextResponse.json({ ...presigned, viewUrl: privateReceiptViewUrl(key) });
    }

    const key = `${safeFolder}/${Date.now()}-${safeName}`;

    const presigned = await createR2PresignedUploadUrl({
      key,
      contentType,
      contentLength: size,
    });

    return NextResponse.json(presigned);
  } catch (error: any) {
    console.error('R2 presign error:', error);
    return NextResponse.json(
      { error: 'Upload is not available right now. Try again.' },
      { status: 500 }
    );
  }
}
