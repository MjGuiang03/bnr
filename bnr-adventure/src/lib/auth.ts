import { UserRole, User } from '@/types';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'bnr-secret-key-change-in-production';

// Initialize admin user
export async function initializeAdmin() {
  const adminEmail = 'admin@bnr.ph';
  const adminPassword = await bcrypt.hash('admin123', 10);

  console.log('*** NEW ADMIN CREDENTIALS ***');
  console.log('Email:', adminEmail);
  console.log('Password:', adminPassword);
  console.log('*** END ADMIN CREDENTIALS ***');

  return { email: adminEmail, password: adminPassword };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(user: Partial<User>): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function decodeToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

export function hasPermission(user: any, requiredRole: UserRole): boolean {
  if (!user || !user.role) return false;
  const roleHierarchy: UserRole[] = [UserRole.ADMIN, UserRole.COORDINATOR, UserRole.USER];
  const userIndex = roleHierarchy.indexOf(user.role);
  const requiredIndex = roleHierarchy.indexOf(requiredRole);
  return userIndex !== -1 && requiredIndex !== -1 && userIndex <= requiredIndex;
}