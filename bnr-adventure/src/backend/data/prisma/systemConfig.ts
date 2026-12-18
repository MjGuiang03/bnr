// System config
import { prisma } from '@/backend/db/prisma';
import type { SystemConfig } from '@/shared/types';
import { out, pick, CONFIG_FIELDS } from './shared';
const DEFAULT_POLICY =
  'Downpayments are 100% refundable or rebookable in the event of PAGASA typhoon signals, DENR trail closures, or natural calamities. Voluntary cancellations within 72 hours of jump-off are transferable to another joiner.';

export async function getSystemConfig(): Promise<SystemConfig> {
  const row = await prisma.systemConfig.upsert({
    where: { id: 'default' },
    create: { id: 'default', cancellationPolicy: DEFAULT_POLICY },
    update: {},
  });
  const { id, ...rest } = row as any;
  return out<SystemConfig>(rest);
}

export async function updateSystemConfig(updates: Partial<SystemConfig>): Promise<SystemConfig> {
  const data: any = pick<SystemConfig>(updates, CONFIG_FIELDS);
  if (data.depositPercentage !== undefined) data.depositPercentage = Math.round(Number(data.depositPercentage));  const row = await prisma.systemConfig.upsert({
    where: { id: 'default' },
    create: { id: 'default', cancellationPolicy: DEFAULT_POLICY, ...data },
    update: data,
  });
  const { id, ...rest } = row as any;
  return out<SystemConfig>(rest);
}
