'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  QrCode,
  Copy,
  Check,
  UploadCloud,
  FileCheck2,
  Sparkles,
  AlertCircle,
  Loader2,
  Trash2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Booking, PaymentMethod } from '@/shared/types';
import { getSystemConfig, createPaymentReceipt, getDepartureBatchById, updateDepartureBatch, USE_DATABASE } from '@/frontend/data/client';
import { holdsSeats } from '@/shared/lib/seats';
import { newIdempotencyKey } from '@/frontend/lib/idempotencyKey';
import { paymentSchema, REFERENCE_MAX_DIGITS } from '@/shared/validation';
import { scanReceipt, stopReceiptOcr } from '@/frontend/lib/receiptOcr';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { PaymentAccountSkeleton } from '@/frontend/components/skeletons/BookingSkeletons';
import BookingStepper from './BookingStepper';

// Receipt rules: browsers can't draw HEIC, and tiny images are unreadable for verification.
const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const RECEIPT_MAX_BYTES = 15 * 1024 * 1024;
const RECEIPT_MIN_SIDE = 200;

const methodLabel: Record<string, string> = { gcash: 'GCash', maya: 'Maya', bdo: 'BDO', bpi: 'BPI', bank_transfer: 'Bank transfer' };

/**
 * Step 2 of booking (payment) and its step 3 confirmation. Shown in the booking modal right after
 * a slot is reserved, in the payment modal on My bookings, and on /bookings/[id]/payment.
 */
export default function PaymentForm({
  booking,
  justReserved = false,
  onSubmitted,
  onDone,
}: {
  booking: Booking;
  /** The booking was made a moment ago in the same modal. */
  justReserved?: boolean;
  /** Called once the receipt is saved (e.g. to reload the list behind the modal). */
  onSubmitted?: () => void;
  /** "Done" on the confirmation step. Without it, the step links to the booking. */
  onDone?: () => void;
}) {
  const [pickedMethod, setSelectedMethod] = useState<PaymentMethod>('gcash');
  const [paymentOption, setPaymentOption] = useState<'deposit' | 'full'>('deposit');
  const [referenceNumber, setReferenceNumber] = useState('');
  // True once the joiner types in the field themselves, so OCR never overwrites their entry.
  const refTyped = useRef(false);
  const [ocrStatus, setOcrStatus] = useState<'idle' | 'reading' | 'filled' | 'notFound'>('idle');
  // Counts receipt picks; an OCR result for an older pick is ignored.
  const uploadSeq = useRef(0);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  // Object key in the private receipts bucket. Empty when the receipt is an inline data URL.
  const [receiptKey, setReceiptKey] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // One key per visit to this form; kept across retries after an error.
  const idempotencyKey = useRef('');
  if (!idempotencyKey.current) idempotencyKey.current = newIdempotencyKey();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // On phones the submit button is pinned, so the message can be off screen when it appears.
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (formError) errorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [formError]);

  const [config, setConfig] = useState<Awaited<ReturnType<typeof getSystemConfig>> | null>(null);
  const [configError, setConfigError] = useState(false);
  const loadConfig = () => {
    setConfigError(false);
    getSystemConfig()
      .then(setConfig)
      .catch((err) => {
        console.error('Error loading payment accounts:', err);
        setConfigError(true);
      });
  };
  useEffect(loadConfig, []);

  // An unpaid booking holds no seats (ADR-029): sending the receipt takes them. Check the departure
  // still has room before asking for money. The server checks again when the receipt arrives.
  const needsSeats = !!booking.batchId && !holdsSeats(booking);
  const [room, setRoom] = useState<{ left: number; closed: boolean } | null>(null);
  useEffect(() => {
    if (!needsSeats || !booking.batchId) return;
    getDepartureBatchById(booking.batchId)
      .then((b) =>
        setRoom(
          b
            ? { left: Math.max(0, b.maxCapacity - (b.bookedSlots || 0)), closed: b.status === 'cancelled' || b.status === 'completed' }
            : { left: 0, closed: true }
        )
      )
      .catch(() => {}); // Unknown: the server still checks.
  }, [needsSeats, booking.batchId]);
  const noRoom = !!room && (room.closed || room.left < booking.participantCount);

  // Free the OCR engine when the form goes away.
  useEffect(() => () => void stopReceiptOcr(), []);

  // Account details and which channels are on come from Admin → Settings.
  const enabledMethods = config?.enabledPaymentMethods?.length ? config.enabledPaymentMethods : ['gcash'];
  const PAYMENT_ACCOUNTS: { id: PaymentMethod; label: string; kind: 'wallet' | 'bank'; accountName: string; number: string; qrUrl?: string }[] = config
    ? ([
        { id: 'gcash', label: 'GCash', kind: 'wallet', accountName: config.gcashName, number: config.gcashNumber, qrUrl: config.gcashQrUrl },
        { id: 'maya', label: 'Maya', kind: 'wallet', accountName: config.mayaName, number: config.mayaNumber, qrUrl: config.mayaQrUrl },
        { id: 'bdo', label: 'BDO', kind: 'bank', accountName: config.bdoAccountName, number: config.bdoAccountNumber, qrUrl: config.bdoQrUrl },
        { id: 'bpi', label: 'BPI', kind: 'bank', accountName: config.bpiAccountName, number: config.bpiAccountNumber, qrUrl: config.bpiQrUrl },
      ].filter((a) => a.number && enabledMethods.includes(a.id as PaymentMethod)) as any)
    : [];
  // Fall back to the first offered channel when the picked one is turned off.
  const selectedMethod: PaymentMethod =
    PAYMENT_ACCOUNTS.find((a) => a.id === pickedMethod)?.id ?? PAYMENT_ACCOUNTS[0]?.id ?? pickedMethod;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Shrink to max 1600px JPEG: keeps reference numbers readable, cuts phone screenshots to a few hundred KB.
  const shrinkImage = (file: File) =>
    new Promise<Blob>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (Math.min(img.width, img.height) < RECEIPT_MIN_SIDE) {
          URL.revokeObjectURL(img.src);
          reject(new Error('too small'));
          return;
        }
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('resize failed'))), 'image/jpeg', 0.85);
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => reject(new Error('Not an image'));
      img.src = URL.createObjectURL(file);
    });

  // Clears the attached receipt. A reference read from it goes too; one the joiner typed stays.
  const removeReceipt = () => {
    uploadSeq.current++;
    if (!refTyped.current && (ocrStatus === 'filled' || ocrStatus === 'reading')) setReferenceNumber('');
    setReceiptUrl('');
    setReceiptKey('');
    setReceiptError(null);
    setOcrStatus('idle');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReceiptError(null);
    if (!RECEIPT_TYPES.includes(file.type)) {
      setReceiptError('Use a JPG, PNG or WebP screenshot of your receipt.');
      return;
    }
    if (file.size === 0) {
      setReceiptError('That file is empty. Take a new screenshot and try again.');
      return;
    }
    if (file.size > RECEIPT_MAX_BYTES) {
      setReceiptError('That image is over 15 MB. Take a screenshot of the receipt instead.');
      return;
    }

    const seq = ++uploadSeq.current;
    setUploading(true);
    try {
      let blob: Blob;
      try {
        blob = await shrinkImage(file);
      } catch (err) {
        setReceiptError(
          (err as Error).message === 'too small'
            ? `That image is too small to read. Use a screenshot at least ${RECEIPT_MIN_SIDE} pixels on each side.`
            : 'We couldn’t open that image. Try another screenshot.'
        );
        return;
      }

      // Read the image before uploading: reject photos that aren't receipts, and fill an empty
      // reference field. If the OCR engine can't load (e.g. offline), accept the image; the admin
      // still checks every receipt.
      setOcrStatus('reading');
      let scan: Awaited<ReturnType<typeof scanReceipt>> | null = null;
      try {
        scan = await scanReceipt(blob);
      } catch (err) {
        console.warn('Receipt OCR unavailable:', err);
      }
      if (seq !== uploadSeq.current) return;
      if (scan && !scan.isReceipt) {
        setOcrStatus('idle');
        setReceiptError(
          'This doesn’t look like a payment receipt. Upload the screenshot of your GCash or bank confirmation showing the amount and reference number.'
        );
        return;
      }
      if (refTyped.current) setOcrStatus('idle');
      else if (scan?.reference) {
        setReferenceNumber(scan.reference.slice(0, REFERENCE_MAX_DIGITS));
        setOcrStatus('filled');
      } else setOcrStatus('notFound');

      // Store in the private R2 bucket when configured; otherwise keep the image inline so payment still works.
      setReceiptKey('');
      const presignRes = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: `receipt-${booking.id}.jpg`, contentType: 'image/jpeg', folder: 'receipts', size: blob.size }),
      });
      if (presignRes.ok) {
        const presign = await presignRes.json();
        const put = await fetch(presign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
        if (seq !== uploadSeq.current) return;
        if (put.ok) {
          // viewUrl is a same-origin link that checks the session; the bucket itself is not public.
          setReceiptKey(presign.key);
          setReceiptUrl(presign.viewUrl);
          return;
        }
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (seq === uploadSeq.current) setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(blob);
    } catch {
      setReceiptError('We couldn’t add that image. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  const totalPrice = booking.price || 2500;
  const depositPct = config?.depositPercentage ?? 50;
  const depositPrice = Math.round(totalPrice * (depositPct / 100));
  const payableAmount = paymentOption === 'deposit' ? depositPrice : totalPrice;
  const v = useFormValidation(paymentSchema, { amount: payableAmount, paymentMethod: selectedMethod, referenceNumber, notes });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const fieldsOk = v.submit();
    if (uploading) {
      setReceiptError('Wait for your receipt to finish uploading.');
      return;
    }
    if (!receiptUrl) setReceiptError('Add a screenshot of your payment receipt.');
    if (!fieldsOk || !receiptUrl) return;

    setIsSubmitting(true);
    try {
      if (!USE_DATABASE) {
        // Browser-storage mode: save a local copy so the admin pages in this browser see it.
        await createPaymentReceipt({
          bookingId: booking.id,
          userId: booking.userId || 'unknown',
          adventureTitle: booking.adventureTitle || 'Expedition',
          amount: payableAmount,
          paymentMethod: selectedMethod,
          referenceNumber: referenceNumber.trim(),
          receiptUrl,
          notes: notes.trim(),
        });
      }

      const res = await fetch(`/api/bookings/${booking.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: payableAmount,
          paymentMethod: selectedMethod,
          referenceNumber: referenceNumber.trim(),
          receiptUrl,
          r2Key: receiptKey || undefined,
          notes: notes.trim(),
          // Same key on every retry of this form, so a double click or retry cannot submit twice.
          idempotencyKey: idempotencyKey.current,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        // 409: the departure filled up or closed. That message already says what to do.
        throw Object.assign(new Error(data.error || 'We couldn’t send your payment proof.'), { final: res.status === 409 });
      }

      if (!USE_DATABASE && needsSeats && booking.batchId) {
        // Browser-storage mode has no server seat counter: take the seats here, as the server does.
        const b = await getDepartureBatchById(booking.batchId).catch(() => null);
        if (b) {
          const booked = (b.bookedSlots || 0) + booking.participantCount;
          await updateDepartureBatch(b.id, {
            bookedSlots: booked,
            status: booked >= b.maxCapacity ? 'sold_out' : booked >= b.maxCapacity * 0.8 ? 'almost_full' : 'open',
          }).catch(() => {});
        }
      }

      setSubmitted(true);
      // A later, different receipt (e.g. after a rejection) must not reuse this key.
      idempotencyKey.current = newIdempotencyKey();
      onSubmitted?.();
    } catch (err: any) {
      console.error('Error submitting payment:', err);
      setFormError(
        err?.final
          ? err.message
          : `${err?.message || 'We couldn’t send your payment proof.'} Your details are still here. Check your connection and try again.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const tileClass = (selected: boolean) =>
    `relative rounded-xl border p-3 text-left transition-colors cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest/40 ${
      selected ? 'border-forest bg-forest/5 ring-1 ring-forest' : 'border-forest/20 hover:border-forest/50'
    }`;
  const inputClass =
    'w-full px-4 py-2.5 rounded-xl bg-white border border-forest/20 text-base text-forest placeholder:text-forest/35 outline-none focus:border-forest';
  const smallBtn =
    'shrink-0 inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest/5 transition-colors';

  /* ── Step 3: receipt sent ── */
  if (submitted) {
    return (
      <div className="font-manrope text-ink">
        <BookingStepper current={2} />
        <div className="text-center">
          <div className="w-14 h-14 bg-moss rounded-full grid place-items-center mx-auto text-forest">
            <FileCheck2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-xl font-semibold text-forest">Receipt sent for verification</h3>
          <p className="mt-2 text-sm text-muted leading-relaxed">
            {referenceNumber ? (
              <>
                Reference <strong className="font-mono text-forest">{referenceNumber}</strong> is logged.{' '}
              </>
            ) : null}
            We’ll check it with the bank and confirm your slot within 24 hours. You’ll get a notification once it’s
            verified.
          </p>
        </div>
        <dl className="mt-5 rounded-2xl bg-forest/5 border border-forest/15 p-4 text-sm space-y-2">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Amount sent</dt>
            <dd className="font-semibold text-forest tabular-nums">₱{payableAmount.toLocaleString()}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Method</dt>
            <dd className="font-semibold text-forest">{methodLabel[selectedMethod] ?? selectedMethod}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Status</dt>
            <dd className="font-semibold text-amber-700">Pending review</dd>
          </div>
        </dl>
        <div className="sheet-actions mt-6 flex flex-col-reverse sm:flex-row gap-2">
          <Link
            href={`/bookings/${booking.id}`}
            className="flex-1 inline-flex items-center justify-center py-3 rounded-full border border-forest/20 bg-white text-sm font-semibold text-forest hover:bg-forest/5 transition-colors"
          >
            View booking
          </Link>
          {onDone ? (
            <button
              type="button"
              onClick={onDone}
              className="flex-1 py-3 rounded-full bg-forest text-sm font-semibold text-white hover:bg-forest-deep transition-colors"
            >
              Done
            </button>
          ) : (
            <Link
              href="/my-bookings"
              className="flex-1 inline-flex items-center justify-center py-3 rounded-full bg-forest text-sm font-semibold text-white hover:bg-forest-deep transition-colors"
            >
              Go to My bookings
            </Link>
          )}
        </div>
      </div>
    );
  }

  /* ── Step 2: payment ── */
  const acct = PAYMENT_ACCOUNTS.find((a) => a.id === selectedMethod) || PAYMENT_ACCOUNTS[0];
  const rejected = (booking.paymentStatus as string) === 'rejected';
  const resubmitting = booking.paymentStatus === 'payment_submitted';

  return (
    <div className="font-manrope text-ink">
      <BookingStepper current={1} />

      {justReserved && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          Booking saved. Seats go to joiners who pay first, so send your payment to secure yours.
        </p>
      )}
      {rejected && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          We couldn’t match your last receipt, so your seats were released. Send a clear screenshot of the transfer to
          secure them again.
        </p>
      )}
      {resubmitting && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          We already have a receipt for this booking. Only send another one if the first was wrong.
        </p>
      )}

      {room && !noRoom && room.left <= 5 && (
        <p className="mb-5 text-sm text-clay-deep">
          Only {room.left} seat{room.left === 1 ? '' : 's'} left on this departure, and they go to joiners who pay first.
        </p>
      )}

      {noRoom && room ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p className="font-semibold">
            {room.closed
              ? 'This departure is closed.'
              : room.left
              ? `Only ${room.left} seat${room.left === 1 ? '' : 's'} left, but this booking is for ${booking.participantCount}.`
              : 'This departure is full.'}
          </p>
          <p className="mt-1">
            {room.closed ? '' : 'Other joiners paid for the seats first. '}Don’t send money for this booking. Pick another
            date, or contact support if you already paid.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/adventures/${booking.adventureId}`}
              className="inline-flex items-center rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-deep"
            >
              See other dates
            </Link>
            <Link
              href="/support"
              className="inline-flex items-center rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-50"
            >
              Contact support
            </Link>
          </div>
        </div>
      ) : (
      <form id={`payment-form-${booking.id}`} onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Amount */}
        <fieldset>
          <legend className="block text-sm font-semibold text-forest mb-1.5">Amount</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className={tileClass(paymentOption === 'deposit')}>
              <input
                type="radio"
                name="payment-option"
                checked={paymentOption === 'deposit'}
                onChange={() => setPaymentOption('deposit')}
                className="sr-only"
              />
              <span className="block text-sm font-semibold text-forest">{depositPct}% deposit</span>
              <span className="block text-xs mt-0.5 text-muted">Secures your slot</span>
              <span className="block mt-2 text-sm font-semibold text-forest tabular-nums">₱{depositPrice.toLocaleString()}</span>
            </label>
            <label className={tileClass(paymentOption === 'full')}>
              <input
                type="radio"
                name="payment-option"
                checked={paymentOption === 'full'}
                onChange={() => setPaymentOption('full')}
                className="sr-only"
              />
              <span className="block text-sm font-semibold text-forest">Full payment</span>
              <span className="block text-xs mt-0.5 text-muted">Nothing left to pay</span>
              <span className="block mt-2 text-sm font-semibold text-forest tabular-nums">₱{totalPrice.toLocaleString()}</span>
            </label>
          </div>
        </fieldset>

        {/* Where to send it */}
        <div>
          <p className="block text-sm font-semibold text-forest mb-1.5">
            Send <span className="tabular-nums">₱{payableAmount.toLocaleString()}</span> to
          </p>
          {configError ? (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              We couldn’t load the payment accounts.{' '}
              <button type="button" onClick={loadConfig} className="font-semibold underline">
                Try again
              </button>
            </div>
          ) : !config ? (
            <PaymentAccountSkeleton />
          ) : !acct ? (
            <div className="rounded-2xl border border-forest/15 bg-white p-4 text-sm text-forest/70">
              No payment account is set up yet. Contact support before sending money.
            </div>
          ) : (
            <div className="space-y-2">
              {PAYMENT_ACCOUNTS.length > 1 && (
                <div className="flex gap-1 rounded-full bg-forest/[0.06] p-1" role="radiogroup" aria-label="Payment channel">
                  {PAYMENT_ACCOUNTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      role="radio"
                      aria-checked={acct.id === a.id}
                      onClick={() => setSelectedMethod(a.id)}
                      className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                        acct.id === a.id ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-forest'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="rounded-xl border border-forest/20 bg-white divide-y divide-forest/10">
                <div className="flex items-center gap-4 px-4 py-3">
                  {acct.qrUrl ? (
                    <img
                      src={acct.qrUrl}
                      alt={`${acct.label} QR code for ${acct.accountName}`}
                      className="w-24 h-24 shrink-0 rounded-lg bg-white p-1 border border-forest/10"
                    />
                  ) : (
                    // Placeholder until the real QR image is added in admin settings. Not scannable on purpose.
                    <div className="w-24 h-24 shrink-0 rounded-lg border-2 border-dashed border-forest/20 grid place-items-center text-center p-1.5">
                      <div>
                        <QrCode className="w-6 h-6 mx-auto text-forest/30" aria-hidden="true" />
                        <p className="mt-1 text-2xs text-muted leading-tight">QR soon. Use the number.</p>
                      </div>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">{acct.label} · {acct.accountName}</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-forest tabular-nums truncate">{acct.number}</p>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(acct.number.replace(/\s/g, ''), acct.id)}
                      className={`${smallBtn} mt-2`}
                    >
                      {copiedKey === acct.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === acct.id ? 'Copied' : acct.kind === 'wallet' ? 'Copy number' : 'Copy account no.'}
                    </button>
                  </div>
                </div>
                {/* Booking reference: joiners add it to the transfer note so payments can be matched */}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted">Put this in the transfer note</p>
                    <p className="font-mono text-sm font-semibold text-forest truncate" title={booking.id}>
                      {booking.id}
                    </p>
                  </div>
                  <button type="button" onClick={() => copyToClipboard(booking.id, 'ref')} className={smallBtn}>
                    {copiedKey === 'ref' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'ref' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Receipt */}
        <div>
          <p className="block text-sm font-semibold text-forest mb-1.5">Receipt screenshot</p>
          <div
            className={`relative border-2 border-dashed rounded-xl p-5 text-center bg-white transition-colors ${
              receiptError ? 'border-rose-400' : 'border-forest/20 hover:border-forest/40'
            }`}
          >
            {receiptUrl ? (
              <div className="space-y-3">
                <img
                  src={receiptUrl}
                  alt="Your payment receipt"
                  className="w-full max-h-56 object-contain rounded-lg border border-forest/10 mx-auto bg-sand"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1 mr-1">
                    <Check className="w-3.5 h-3.5" /> Receipt attached
                  </span>
                  <label
                    className={`inline-flex items-center gap-1.5 rounded-full border border-forest/20 px-3 py-1.5 text-xs phone:text-sm font-semibold text-forest hover:bg-sand ${
                      uploading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> {uploading ? 'Adding…' : 'Replace'}
                    <input type="file" accept={RECEIPT_TYPES.join(',')} disabled={uploading} onChange={handleFileUpload} className="sr-only" />
                  </label>
                  <button
                    type="button"
                    onClick={removeReceipt}
                    disabled={uploading}
                    aria-label="Remove uploaded receipt"
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs phone:text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="cursor-pointer block">
                {uploading ? (
                  <Loader2 className="w-7 h-7 text-forest/40 mx-auto mb-2 animate-spin" aria-hidden="true" />
                ) : (
                  <UploadCloud className="w-7 h-7 text-forest/40 mx-auto mb-2" aria-hidden="true" />
                )}
                <p className="text-sm font-semibold text-forest">
                  {uploading ? (ocrStatus === 'reading' ? 'Checking your receipt…' : 'Adding your receipt…') : 'Tap to add your receipt'}
                </p>
                <p className="mt-0.5 text-xs text-muted">GCash or bank confirmation · JPG, PNG or WebP, up to 15 MB</p>
                <input
                  type="file"
                  accept={RECEIPT_TYPES.join(',')}
                  disabled={uploading}
                  aria-invalid={!!receiptError}
                  aria-describedby={receiptError ? `receipt-error-${booking.id}` : undefined}
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            )}
          </div>
          <FieldError id={`receipt-error-${booking.id}`} message={receiptError ?? undefined} />
        </div>

        {/* Reference number */}
        <div>
          <label htmlFor={`ref-${booking.id}`} className="block text-sm font-semibold text-forest mb-1.5">
            Reference number <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`ref-${booking.id}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="e.g. 1002938419283"
            value={referenceNumber}
            maxLength={REFERENCE_MAX_DIGITS}
            {...v.field('referenceNumber')}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, REFERENCE_MAX_DIGITS);
              refTyped.current = digits !== '';
              setReferenceNumber(digits);
              if (ocrStatus !== 'reading') setOcrStatus('idle');
            }}
            className={`${inputClass} font-mono`}
          />
          <FieldError {...v.errorProps('referenceNumber')} />
          {ocrStatus !== 'idle' && !v.errorProps('referenceNumber').message && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
              {ocrStatus === 'reading' && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking your receipt…
                </>
              )}
              {ocrStatus === 'filled' && (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-clay" /> Filled from your receipt. Check it matches.
                </>
              )}
              {ocrStatus === 'notFound' && 'We couldn’t read a reference number. Type it if you have it.'}
            </p>
          )}
        </div>

        {/* Notes */}
        <div>
          <label htmlFor={`notes-${booking.id}`} className="block text-sm font-semibold text-forest mb-1.5">
            Notes <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`notes-${booking.id}`}
            type="text"
            placeholder="e.g. Sent via cousin's GCash account (Maria Cruz)"
            value={notes}
            maxLength={500}
            {...v.field('notes')}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass}
          />
          <FieldError {...v.errorProps('notes')} />
        </div>

        <div className="p-4 rounded-2xl bg-forest/5 border border-forest/15 phone:hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted font-medium">Due now</p>
              <p className="text-sm text-muted">
                {paymentOption === 'deposit' ? `${depositPct}% of ₱${totalPrice.toLocaleString()}` : 'Full payment'}
              </p>
            </div>
            <span className="font-display text-2xl font-semibold text-forest">₱{payableAmount.toLocaleString()}</span>
          </div>
        </div>
        <p className="flex items-start gap-2 text-xs text-muted">
          <ShieldCheck className="w-4 h-4 shrink-0 text-forest/50" aria-hidden="true" />
          All downpayments are 100% refundable or rebookable in the event of severe weather advisories or DENR trail closures.
        </p>

        {formError && (
          <p ref={errorRef} role="alert" className="phone:scroll-mb-28 flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            {formError}
          </p>
        )}

        <div className="sheet-actions">
          <p className="hidden phone:block self-center leading-tight">
            <span className="block text-xs text-muted">{paymentOption === 'deposit' ? 'Deposit' : 'Full payment'}</span>
            <span className="font-display text-xl font-semibold text-forest">₱{payableAmount.toLocaleString()}</span>
          </p>
          <button
            type="submit"
            disabled={isSubmitting || uploading}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Sending your receipt…
              </>
            ) : (
              'Submit for verification'
            )}
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
