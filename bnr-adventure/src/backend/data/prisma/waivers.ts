// Waivers
import { prisma } from '@/backend/db/prisma';
import type { Booking, BookingWaiver } from '@/shared/types';
import { out, outAll } from './shared';

export async function getAllWaivers(): Promise<BookingWaiver[]> {
  return outAll<BookingWaiver>(await prisma.bookingWaiver.findMany({ orderBy: { signedAt: 'desc' } }));
}

export async function getWaiverByBookingId(bookingId: string): Promise<BookingWaiver | null> {
  return out<BookingWaiver>(await prisma.bookingWaiver.findUnique({ where: { bookingId } }));
}

export async function submitWaiver(waiverData: Omit<BookingWaiver, 'id' | 'signedAt'>): Promise<BookingWaiver> {
  const booking = await prisma.booking.findUnique({ where: { id: waiverData.bookingId } });
  if (!booking) throw new Error('Booking not found.');
  const fields = {
    participantName: waiverData.participantName,
    emergencyContactName: waiverData.emergencyContactName,
    emergencyContactPhone: waiverData.emergencyContactPhone,
    relationship: waiverData.relationship,
    medicalConditions: waiverData.medicalConditions,
    allergies: waiverData.allergies,
  };
  const row = await prisma.bookingWaiver.upsert({
    where: { bookingId: booking.id },
    create: { ...fields, bookingId: booking.id, userId: booking.userId },
    update: { ...fields, signedAt: new Date() },
  });
  await prisma.booking.update({ where: { id: booking.id }, data: { waiverSigned: true } });
  return out<BookingWaiver>(row);
}
