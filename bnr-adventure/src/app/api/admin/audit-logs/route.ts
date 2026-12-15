import { NextRequest, NextResponse } from 'next/server';
import { getAllAuditLogs, createAuditLog } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET() {
  try {
    const logs = await getAllAuditLogs();
    return NextResponse.json(
      { logs },
      { headers: cacheHeaders(15, 30, 'private') }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch audit logs' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const log = await createAuditLog(body);
    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create audit log' },
      { status: 500 }
    );
  }
}
