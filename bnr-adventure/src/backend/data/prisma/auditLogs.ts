// Audit logs
import { prisma } from '@/backend/db/prisma';
import type { AuditFilter, AuditLog, AuditLogList } from '@/shared/types';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';
import { csvField, out, outAll } from './shared';

export async function getAllAuditLogs(): Promise<AuditLog[]> {
  return outAll<AuditLog>(await prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 500 }));
}

function auditWhere(category: AuditFilter, q: string) {
  const text = q.trim();
  const like = { contains: text, mode: 'insensitive' as const };
  return {
    ...(category !== 'all' ? { category } : {}),
    ...(text ? { OR: [{ actorName: like }, { action: like }, { details: like }, { targetId: like }] } : {}),
  };
}

/** One page of the audit log, newest first. Every entry can be reached (the old list stopped at 500). */
export async function listAuditLogs({ category = 'all', q = '', page = 1 }: { category?: AuditFilter; q?: string; page?: number }): Promise<AuditLogList> {
  const where = auditWhere(category, q);
  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { timestamp: 'desc' }, skip: (page - 1) * ROWS_PER_PAGE, take: ROWS_PER_PAGE }),
    prisma.auditLog.count({ where }),
  ]);
  return { rows: outAll<AuditLog>(rows), total, page, pageSize: ROWS_PER_PAGE, counts: {} };
}

export const AUDIT_EXPORT_LIMIT = 10_000;

/** The matching entries as CSV, newest first, at most AUDIT_EXPORT_LIMIT rows. */
export async function exportAuditLogsCsv({ category = 'all', q = '' }: { category?: AuditFilter; q?: string }): Promise<string> {
  const rows = await prisma.auditLog.findMany({ where: auditWhere(category, q), orderBy: { timestamp: 'desc' }, take: AUDIT_EXPORT_LIMIT });
  const headers = ['Timestamp', 'Actor', 'Role', 'Category', 'Action', 'Target ID', 'Details'];
  const lines = rows.map((l) =>
    [l.timestamp.toISOString(), csvField(l.actorName), l.actorRole, l.category, csvField(l.action), csvField(l.targetId), csvField(l.details)].join(',')
  );
  return [headers.join(','), ...lines].join('\n');
}

export async function createAuditLog(logData: Omit<AuditLog, 'id' | 'timestamp'>): Promise<AuditLog> {
  return out<AuditLog>(await prisma.auditLog.create({ data: { ...logData } }));
}
