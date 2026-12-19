import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { USE_DATABASE } from '@/shared/config/features';
import { sendDailyReminders } from '@/backend/services/reminders';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function sameSecret(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Vercel Cron calls this once a day (see vercel.json) and sends "Authorization: Bearer $CRON_SECRET".
// Without CRON_SECRET set, every call is refused.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get('authorization') || '', `Bearer ${secret}`)) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401 });
  }
  if (!USE_DATABASE) return NextResponse.json({ skipped: 'Reminders need NEXT_PUBLIC_USE_DATABASE=true.' });
  try {
    const result = await sendDailyReminders();
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Daily reminders failed:', error);
    return NextResponse.json({ error: 'Reminders failed. See the server log.' }, { status: 500 });
  }
}
