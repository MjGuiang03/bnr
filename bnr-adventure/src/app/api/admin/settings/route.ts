import { NextRequest, NextResponse } from 'next/server';
import { getSystemConfig, updateSystemConfig } from '@/lib/db';

export async function GET() {
  try {
    const config = await getSystemConfig();
    return NextResponse.json({ config });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load system configuration' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const config = await updateSystemConfig(body);
    return NextResponse.json({ config });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update system configuration' },
      { status: 500 }
    );
  }
}
