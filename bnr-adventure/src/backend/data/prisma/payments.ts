// Payment receipts
import { prisma } from '@/backend/db/prisma';
import type { PaymentReceipt, PaymentReceiptStatus } from '@/shared/types';
import { out } from './shared';
import { isUniqueViolation, lockBooking, changeBooking } from './bookings';
import { receiptViewUrl } from '@/backend/services/receipts';

// The stored image is never loaded here: an inline receipt is a data URL of up to 5 MB (ADR-026).
// Every receipt gets receiptViewUrl instead, which checks access and serves the image.
const NO_IMAGE = { receiptUrl: true } as const;
const outReceipt = (row: any): PaymentReceipt => out<PaymentReceipt>({ ...row, receiptUrl: receiptViewUrl(row.id) });

export async function getAllPaymentReceipts(): Promise<PaymentReceipt[]> {
  const rows = await prisma.paymentReceipt.findMany({ omit: NO_IMAGE, orderBy: { submittedAt: 'desc' } });
  return rows.map(outReceipt);
}

export async function getPaymentReceiptById(id: string): Promise<PaymentReceipt | null> {
  const row = await prisma.paymentReceipt.findUnique({ where: { id }, omit: NO_IMAGE });
  return row && outReceipt(row);
}

export async function getPaymentReceiptsByBookingId(bookingId: string): Promise<PaymentReceipt[]> {
  const rows = await prisma.paymentReceipt.findMany({ where: { bookingId }, omit: NO_IMAGE, orderBy: { submittedAt: 'desc' } });
  return rows.map(outReceipt);
}

/** The earlier receipt sent with this idempotency key, if it was for this booking. */
async function receiptForKey(bookingId: string, key: string): Promise<PaymentReceipt | null> {
  const existing = await prisma.paymentReceipt.findUnique({ where: { idempotencyKey: key }, omit: NO_IMAGE });
  if (!existing) return null;
  if (existing.bookingId !== bookingId) throw new Error('This payment request was already used. Refresh the page and try again.');
  return outReceipt(existing);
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
    row = await prisma.$transaction(async (tx) => {
      const current = await lockBooking(tx, booking.id);
      if (!current) throw new Error('Booking not found.');
      const created = await tx.paymentReceipt.create({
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
        omit: NO_IMAGE,
      });
      // Sending a receipt is what takes the booking's seats (ADR-029); a second receipt keeps the ones it holds.
      // Too few seats left throws, so the receipt is not saved either.
      if (current.paymentStatus !== 'verified') {
        await changeBooking(tx, current, { paymentStatus: 'payment_submitted' }, 'pay');
      }
      return created;
    });
  } catch (err) {
    // Two identical submits raced and the other one was saved first (this one rolled back, seats included).
    if (key && isUniqueViolation(err)) {
      const earlier = await receiptForKey(booking.id, key);
      if (earlier) return earlier;
    }
    throw err;
  }

  // The route or RPC handler tells every admin a receipt is waiting (notify.receiptSubmitted).
  return outReceipt(row);
}

export async function updatePaymentReceiptStatus(
  id: string,
  status: PaymentReceiptStatus,
  rejectionReason?: string
): Promise<PaymentReceipt | null> {
  const existing = await prisma.paymentReceipt.findUnique({ where: { id }, select: { bookingId: true } });
  if (!existing) return null;

  const reason = status === 'rejected' ? rejectionReason?.trim() || 'Payment details could not be verified.' : null;
  // Receipt and booking change together or not at all. The RPC handler notifies the traveler after (notify.paymentReviewed).
  const row = await prisma.$transaction(async (tx) => {
    const booking = await lockBooking(tx, existing.bookingId);
    const updated = await tx.paymentReceipt.update({
      where: { id },
      data: {
        status,
        verifiedAt: status === 'verified' ? new Date() : null,
        rejectionReason: reason,
      },
      omit: NO_IMAGE,
    });
    if (!booking) return updated;
    if (status === 'verified') {
      // Approving takes the seats when the booking doesn't hold them yet: the traveler cancelled after
      // sending this receipt, or an earlier rejection gave them back. Too few left throws and leaves
      // the receipt unchanged.
      await changeBooking(
        tx,
        booking,
        { status: 'confirmed', paymentStatus: 'verified' },
        booking.status === 'cancelled' ? 'reactivate' : 'verify'
      );
    } else if (status === 'rejected' && booking.paymentStatus !== 'verified') {
      // Rejecting gives the seats back, unless another receipt for this booking is still waiting for review.
      const waiting = await tx.paymentReceipt.count({ where: { bookingId: booking.id, status: 'submitted' } });
      await changeBooking(tx, booking, { paymentStatus: waiting ? 'payment_submitted' : 'rejected' }, 'verify');
    }
    return updated;
  });
  return outReceipt(row);
}
