import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { adminCreateUserSchema, userRole, id } from '@/shared/validation';
import { z } from 'zod';
import { getAllUsers, createUser, updateUserRole, getUserByEmail, createAuditLog } from '@/backend/data';
import { requireAdmin } from '@/backend/auth/guards';
import { UserRole } from '@/shared/types';
import { roleChanged } from '@/backend/services/notify';

const roleChangeSchema = z.object({ userId: id('user'), role: userRole });

export async function GET(request: NextRequest) {
  const s = await requireAdmin(request);
  if (s instanceof NextResponse) return s;
  const users = (await getAllUsers()).map(({ password, ...u }: any) => u);
  return NextResponse.json(users, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const s = await requireAdmin(request);
  if (s instanceof NextResponse) return s;
  try {
    const parsed = parseBody(adminCreateUserSchema, await request.json().catch(() => ({})));
    if ('response' in parsed) return parsed.response;
    const { name, email, password, role } = parsed.data;
    if (await getUserByEmail(email)) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });

    const user = await createUser(name, email, password, undefined, undefined, role as UserRole);
    await createAuditLog({
      actorId: s.id, actorName: s.name, actorRole: s.role,
      action: 'Created account', category: 'user', targetId: user.id, details: `${user.email} as ${user.role}`,
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json({ error: 'We couldn’t create the account. Try again.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const s = await requireAdmin(request);
  if (s instanceof NextResponse) return s;
  const parsed = parseBody(roleChangeSchema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const { userId, role } = parsed.data;
  if (userId === s.id) return NextResponse.json({ error: 'You cannot change your own role.' }, { status: 403 });
  const ok = await updateUserRole(userId, role as UserRole);
  if (ok) await roleChanged(userId, role);
  return ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'User not found.' }, { status: 404 });
}
