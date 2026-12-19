// Users
import { prisma } from '@/backend/db/prisma';
import { hashPassword } from '@/backend/auth/password';
import type { NotificationPrefs, User, UserRole } from '@/shared/types';
import { publicUser, pick } from './shared';

export async function getAllUsers(): Promise<User[]> {
  const rows = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  return rows.map((u) => publicUser(u)!) ;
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
