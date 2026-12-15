import { NextRequest, NextResponse } from 'next/server';
import { getAllSupportTickets, createSupportTicket, resolveSupportTicket } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || undefined;
    const tickets = await getAllSupportTickets(userId);
    return NextResponse.json(
      { tickets },
      { headers: cacheHeaders(15, 30, 'private') }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch support tickets' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, userName, userEmail, bookingId, subject, message } = body;

    if (!subject || !message) {
      return NextResponse.json(
        { error: 'Subject and message are required' },
        { status: 400 }
      );
    }

    const ticket = await createSupportTicket({
      userId: userId || 'guest',
      userName: userName || 'Explorer',
      userEmail: userEmail || '',
      bookingId: bookingId || undefined,
      subject,
      message,
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to submit support ticket' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id) {
      return NextResponse.json({ error: 'Ticket ID required' }, { status: 400 });
    }
    const ok = await resolveSupportTicket(id);
    if (!ok) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Ticket resolved' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update ticket' },
      { status: 500 }
    );
  }
}
