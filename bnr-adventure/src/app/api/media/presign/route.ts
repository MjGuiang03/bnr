import { NextRequest, NextResponse } from 'next/server';
import { createR2PresignedUploadUrl, isR2Configured } from '@/lib/r2';

const ALLOWED_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function POST(request: NextRequest) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        {
          error:
            'Cloudflare R2 is not configured yet. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL to your .env file.',
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { filename, contentType, folder = 'videos' } = body;

    if (!filename || !contentType) {
      return NextResponse.json(
        { error: 'filename and contentType are required' },
        { status: 400 }
      );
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
    const key = `${safeFolder}/${Date.now()}-${safeName}`;

    const presigned = await createR2PresignedUploadUrl({
      key,
      contentType,
    });

    return NextResponse.json(presigned);
  } catch (error: any) {
    console.error('R2 presign error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate upload URL' },
      { status: 500 }
    );
  }
}
