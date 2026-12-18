import { NextRequest, NextResponse } from 'next/server';
import { deleteR2Object, isR2Configured } from '@/backend/services/r2';
import { isAdmin } from '@/backend/auth/session';
import { getSession } from '@/backend/auth/currentSession';

export async function DELETE(request: NextRequest) {
  if (!isAdmin(await getSession(request))) {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        { error: 'Cloudflare R2 is not configured.' },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json({ error: 'key query param is required' }, { status: 400 });
    }

    await deleteR2Object(key);
    return NextResponse.json({ message: 'Deleted object from R2', key });
  } catch (error: any) {
    console.error('R2 delete error:', error);
    return NextResponse.json(
      { error: 'We couldn’t delete that file. Try again.' },
      { status: 500 }
    );
  }
}
