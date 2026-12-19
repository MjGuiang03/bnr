// Payment receipts
import { prisma } from '@/backend/db/prisma';
import type { PaymentReceipt, PaymentReceiptStatus } from '@/shared/types';
import { out, outAll } from './shared';
import { isUniqueViolation } from './bookings';

export async function getAllPaymentReceipts(): Promise<PaymentReceipt[]> {
  return outAll<PaymentReceipt>(await prisma.paymentReceipt.findMany({ orderBy: { submittedAt: 'desc' } }));
}

export async function getPaymentReceiptById(id: string): Promise<PaymentReceipt | null> {
  return out<PaymentReceipt>(await prisma.paymentReceipt.findUnique({ where: { id } }));
}

export async function getPaymentReceiptsByBookingId(bookingId: string): Promise<PaymentReceipt[]> {
  return outAll<PaymentReceipt>(
    await prisma.paymentReceipt.findMany({ where: { bookingId }, orderBy: { submittedAt: 'desc' } })
  );
}

/** The earlier receipt sent with this idempotency key, if it was for this booking. */
async function receiptForKey(bookingId: string, key: string): Promise<PaymentReceipt | null> {
  const existing = await prisma.paymentReceipt.findUnique({ where: { idempotencyKey: key } });
  if (!existing) return null;
  if (existing.bookingId !== bookingId) throw new Error('This payment request was already used. Refresh the page and try again.');
  return out<PaymentReceipt>(existing);
}

export async function createPaymentReceipt(
  receiptData: Omit<PaymentReceipt, 'id' | 'status' | 'submittedAt'> & {
    status?: PaymentReceiptStatus;
    r2Key?: string;
    idempotencyKey?: string;
  }
): Promise<PaymentReceipt> {
  const booking = await prisma.booking.findUnique({ where: { id: receiptData.bookingId } });
  if (!booking) throw new Error('Booking not found.');

  // A repeated submit (double click, network retry) returns the first receipt instead of adding another.
  const key = receiptData.idempotencyKey;
  if (key) {
    const earlier = await receiptForKey(booking.id, key);
    if (earlier) return earlier;
  }

  let row;
  try {
    row = await prisma.paymentReceipt.create({
      data: {
        bookingId: booking.id,
        userId: booking.userId,
        adventureTitle: booking.adventureTitle,
        amount: Math.round(Number(receiptData.amount) || 0),
        paymentMethod: receiptData.paymentMethod,
        referenceNumber: receiptData.referenceNumber,
        receiptUrl: receiptData.receiptUrl,
        r2Key: receiptData.r2Key,
        notes: receiptData.notes,
        status: 'submitted',
        idempotencyKey: key || null,
      },
    });
  } catch (err) {
    // Two identical submits raced and the other one was saved first.
    if (key && isUniqueViolation(err)) {
      const earlier = await receiptForKey(booking.id, key);
      if (earlier) return earlier;
    }
    throw err;
  }
  await prisma.booking.update({ where: { id: booking.id }, data: { paymentStatus: 'payment_submitted' } });

  // The route or RPC handler tells every admin a receipt is waiting (notify.receiptSubmitted).
  return out<PaymentReceipt>(row);
}

export async function updatePaymentReceiptStatus(
  id: string,
  status: PaymentReceiptStatus,
  rejectionReason?: string
): Promise<PaymentReceipt | null> {
  const existing = await prisma.paymentReceipt.findUnique({ where: { id } });
  if (!existing) return null;

  const reason = status === 'rejected' ? rejectionReason?.trim() || 'Payment details could not be verified.' : null;
  // Receipt and booking change together or not at all. The RPC handler notifies the traveler after (notify.paymentReviewed).
  const row = await prisma.$transaction(async (tx) => {
    const updated = await tx.paymentReceipt.update({
      where: { id },
      data: {
        status,
        verifiedAt: status === 'verified' ? new Date() : null,
        rejectionReason: reason,
      },
    });
    if (status === 'verified') {
      await tx.booking.update({ where: { id: updated.bookingId }, data: { status: 'confirmed', paymentStatus: 'verified' } });
    } else if (status === 'rejected') {
      await tx.booking.update({ where: { id: updated.bookingId }, data: { paymentStatus: 'rejected' } });
    }
    return updated;
  });
  return out<PaymentReceipt>(row);
}
