import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, createUser, updateUserRole, getUserByEmail } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';
import { UserRole } from '@/types';

// GET: List all users for admin
export async function GET(request: NextRequest) {
  try {
    const users = await getAllUsers();
    return NextResponse.json(users, {
      headers: cacheHeaders(30, 60, 'private'),
    });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST: Create a user / coordinator
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      );
    }

    const user = await createUser(name, email, password);
    if (role && Object.values(UserRole).includes(role)) {
      await updateUserRole(user.id, role);
      user.role = role;
    }

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}

// PUT: Update user role
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role) {
      return NextResponse.json(
        { error: 'Missing user ID or role' },
        { status: 400 }
      );
    }

    const success = await updateUserRole(userId, role);
    if (!success) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
