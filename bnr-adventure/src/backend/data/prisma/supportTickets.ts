// Support tickets
import { prisma } from '@/backend/db/prisma';
import type { SupportTicket } from '@/shared/types';
import { out, outAll } from './shared';

export async function getAllSupportTickets(userId?: string): Promise<SupportTicket[]> {
  return outAll<SupportTicket>(
    await prisma.supportTicket.findMany({ where: userId ? { userId } : undefined, orderBy: { createdAt: 'desc' } })
  );
}

export async function createSupportTicket(
  ticketData: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
): Promise<SupportTicket> {
  const row = await prisma.supportTicket.create({
    data: {
      userId: ticketData.userId,
      userName: ticketData.userName,
      userEmail: ticketData.userEmail,
      bookingId: ticketData.bookingId,
      subject: ticketData.subject,
      message: ticketData.message,
    },
  });
  // The RPC handler tells the admins (notify.supportTicketCreated).
  return out<SupportTicket>(row);
}

export async function resolveSupportTicket(id: string): Promise<boolean> {
  return (await prisma.supportTicket.updateMany({ where: { id }, data: { status: 'resolved' } })).count > 0;
}
