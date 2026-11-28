import { NextRequest, NextResponse } from 'next/server';
import { deleteAdventure as dbDeleteAdventure, updateAdventure as dbUpdateAdventure } from '@/lib/db';

// GET
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const adventure = await dbUpdateAdventure(params.id, {}); // Just check existence
    if (!adventure) {
      return NextResponse.json(
        { error: 'Adventure not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({});
  } catch (error) {
    console.error('Adventure lookup error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch adventure' },
      { status: 500 }
    );
  }
}

// PUT: Update adventure
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const adventure = await dbUpdateAdventure(params.id, body);

    if (!adventure) {
      return NextResponse.json(
        { error: 'Adventure not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(adventure);
  } catch (error) {
    console.error('Update adventure error:', error);
    return NextResponse.json(
      { error: 'Failed to update adventure' },
      { status: 500 }
    );
  }
}

// DELETE: Delete adventure
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const success = await dbDeleteAdventure(params.id);
    if (!success) {
      return NextResponse.json(
        { error: 'Adventure not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete adventure error:', error);
    return NextResponse.json(
      { error: 'Failed to delete adventure' },
      { status: 500 }
    );
  }
}