import bcrypt from 'bcryptjs';
import { UserRole } from '@/shared/types';

export const BCRYPT_COST = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hasPermission(user: { role?: string } | null, requiredRole: UserRole): boolean {
  if (!user || !user.role) return false;
  const roleHierarchy: string[] = [UserRole.ADMIN, UserRole.COORDINATOR, UserRole.USER];
  const userIndex = roleHierarchy.indexOf(user.role);
  const requiredIndex = roleHierarchy.indexOf(requiredRole);
  return userIndex !== -1 && requiredIndex !== -1 && userIndex <= requiredIndex;
}
