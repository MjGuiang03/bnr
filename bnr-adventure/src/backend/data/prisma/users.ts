// Users
import { prisma } from '@/backend/db/prisma';
import { hashPassword } from '@/backend/auth/password';
import type { NotificationPrefs, StaffOption, User, UserFilter, UserList, UserListRow, UserRole } from '@/shared/types';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';
import { out, publicUser, pick } from './shared';

export async function getAllUsers(): Promise<User[]> {
  const rows = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  return rows.map((u) => publicUser(u)!) ;
}

/** Admins and coordinators, oldest account first, for the "who leads this trip" pickers. */
export async function getStaffOptions(): Promise<StaffOption[]> {
  const rows = await prisma.user.findMany({
    where: { role: { in: ['ADMIN', 'COORDINATOR'] } },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, role: true },
  });
  return rows.map((u) => out<StaffOption>(u));
}

/** One page of /admin/users, oldest account first, with the count of each role. */
export async function listUsers({ role = 'All', q = '', page = 1 }: { role?: UserFilter; q?: string; page?: number }): Promise<UserList> {
  const text = q.trim();
  const where = {
    ...(role !== 'All' ? { role: role as any } : {}),
    ...(text ? { OR: [{ name: { contains: text, mode: 'insensitive' as const } }, { email: { contains: text, mode: 'insensitive' as const } }] } : {}),
  };
  const [rows, total, byRole] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * ROWS_PER_PAGE,
      take: ROWS_PER_PAGE,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.user.count({ where }),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
  ]);
  const count = (r: string) => byRole.find((g) => g.role === r)?._count._all ?? 0;
  return {
    rows: rows.map((u) => out<UserListRow>(u)),
    total,
    page,
    pageSize: ROWS_PER_PAGE,
    counts: {
      All: byRole.reduce((s, g) => s + g._count._all, 0),
      ADMIN: count('ADMIN'),
      COORDINATOR: count('COORDINATOR'),
      USER: count('USER'),
    },
  };
}

export async function getUserById(userId: string): Promise<User | null> {
  return publicUser(await prisma.user.findUnique({ where: { id: userId } }));
}

export async function getUserByEmail(email: string): Promise<User | null> {
  return publicUser(await prisma.user.findFirst({ where: { email: { equals: email.trim(), mode: 'insensitive' } } }));
}

/** Includes the password hash. Only for the login route. */
export async function getUserForLogin(email: string) {
  return prisma.user.findFirst({ where: { email: { equals: email.trim(), mode: 'insensitive' } } });
}

export async function createUser(
  name: string,
  email: string,
  password: string,
  phone?: string,
  emergencyContact?: string,
  role?: UserRole
): Promise<User> {
  const row = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: await hashPassword(password),
      phone,
      emergencyContact,
      role: (role as any) || 'USER',
    },
  });
  return publicUser(row)!;
}

export async function updateUser(userId: string, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
  const allowed: any = pick<User>(data, ['name', 'phone', 'emergencyContact', 'avatar']);
  try {
    return publicUser(await prisma.user.update({ where: { id: userId }, data: allowed }));
  } catch {
    return null;
  }
}

export async function updateNotificationPrefs(userId: string, prefs: NotificationPrefs): Promise<User | null> {
  const data: any = pick<User>(prefs, ['emailNotifications', 'bookingUpdates']);
  try {
    return publicUser(await prisma.user.update({ where: { id: userId }, data }));
  } catch {
    return null;
  }
}

export async function updateUserRole(userId: string, role: UserRole): Promise<boolean> {
  const r = await prisma.user.updateMany({ where: { id: userId }, data: { role: role as any } });
  return r.count > 0;
}
