// Audit logs
import { prisma } from '@/backend/db/prisma';
import type { AuditLog } from '@/shared/types';
import { out, outAll } from './shared';

export async function getAllAuditLogs(): Promise<AuditLog[]> {
  return outAll<AuditLog>(await prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 500 }));
}

export async function createAuditLog(logData: Omit<AuditLog, 'id' | 'timestamp'>): Promise<AuditLog> {
  return out<AuditLog>(await prisma.auditLog.create({ data: { ...logData } }));
}
