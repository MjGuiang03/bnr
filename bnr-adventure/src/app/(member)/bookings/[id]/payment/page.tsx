'use client';

import { useEffect, useRef, useState } from 'react';
import { newIdempotencyKey } from '@/frontend/lib/idempotencyKey';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  QrCode,
  Copy,
  Check,
  UploadCloud,
  FileCheck2,
  Clock,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Info,
} from 'lucide-react';
import { Booking, Adventure, PaymentMethod } from '@/shared/types';
import { getAdventureById, getBookingById, getSystemConfig, createPaymentReceipt, USE_DATABASE } from '@/frontend/data/client';

import { paymentSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
export default function BookingPaymentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('gcash');
  const [paymentOption, setPaymentOption] = useState<'deposit' | 'full'>('deposit');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [refCopied, setRefCopied] = useState(false);
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  // Object key in the private receipts bucket. Empty when the receipt is an inline data URL.
  const [receiptKey, setReceiptKey] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // One key per visit to this form; kept across retries after an error.
  const idempotencyKey = useRef('');
  if (!idempotencyKey.current) idempotencyKey.current = newIdempotencyKey();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // On phones the submit button is pinned, so the message can be off screen when it appears.
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (formError) errorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [formError]);
  const [config, setConfig] = useState<Awaited<ReturnType<typeof getSystemConfig>> | null>(null);

  useEffect(() => {
    getSystemConfig().then(setConfig).catch(() => {});
  }, []);

  // Account details come from Admin → Settings.
  const PAYMENT_ACCOUNTS: { id: PaymentMethod; label: string; kind: 'wallet' | 'bank'; accountName: string; number: string; qrUrl?: string }[] = config
    ? [
        { id: 'gcash', label: 'GCash', kind: 'wallet', accountName: config.gcashName, number: config.gcashNumber, qrUrl: config.gcashQrUrl },
        { id: 'maya', label: 'Maya', kind: 'wallet', accountName: config.mayaName, number: config.mayaNumber, qrUrl: config.mayaQrUrl },
        { id: 'bdo', label: 'BDO', kind: 'bank', accountName: config.bdoAccountName, number: config.bdoAccountNumber, qrUrl: config.bdoQrUrl },
        { id: 'bpi', label: 'BPI', kind: 'bank', accountName: config.bpiAccountName, number: config.bpiAccountNumber, qrUrl: config.bpiQrUrl },
      ].filter((a) => a.number) as any
    : [];

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?next=/bookings/${params.id}/payment`);
      return;
    }

    if (!params?.id) return;

    getBookingById(params.id)
      .then(async (b) => {
        if (!b) {
          const res = await fetch(`/api/bookings/${params.id}`);
          if (res.ok) {
            const data = await res.json();
            return data as Booking;
          }
          return null;
        }
        return b;
      })
      .then(async (b) => {
        if (!b) {
          setError('Booking record not found.');
          setLoading(false);
          return;
        }
        setBooking(b);
        if (b.adventureId) {
          const adv = await getAdventureById(b.adventureId);
          setAdventure(adv);
        }
      })
      .catch((err) => {
        console.error('Error loading booking:', err);
        setError('Failed to load reservation details.');
      })
      .finally(() => setLoading(false));
  }, [params.id, router]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const [uploading, setUploading] = useState(false);

  // Shrink to max 1600px JPEG: keeps reference numbers readable, cuts phone screenshots to a few hundred KB.
  const shrinkImage = (file: File) =>
    new Promise<Blob>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    if (!file.type.startsWith('image/')) {
      setFormError('Add a screenshot or photo (JPG or PNG) of your receipt.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFormError('That image is over 15 MB. Take a screenshot of the receipt instead.');
      return;
    }

    setUploading(true);
    try {
      const blob = await shrinkImage(file);

      // Store in the private R2 bucket when configured; otherwise keep the image inline so payment still works.
      setReceiptKey('');
      const presignRes = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: `receipt-${params.id}.jpg`, contentType: 'image/jpeg', folder: 'receipts', size: blob.size }),
      });
      if (presignRes.ok) {
        const presign = await presignRes.json();
        const put = await fetch(presign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
        if (put.ok) {
          // viewUrl is a same-origin link that checks the session; the bucket itself is not public.
          setReceiptKey(presign.key);
          setReceiptUrl(presign.viewUrl);
          return;
        }
      }
      const reader = new FileReader();
      reader.onloadend = () => setReceiptUrl(reader.result as string);
      reader.readAsDataURL(blob);
    } catch {
      setFormError('We couldn’t read that image. Try another screenshot.');
    } finally {
      setUploading(false);
    }
  };

  const totalPrice = booking?.price || 2500;
  const depositPrice = Math.round(totalPrice * ((config?.depositPercentage ?? 50) / 100));
  const payableAmount = paymentOption === 'deposit' ? depositPrice : totalPrice;
  const v = useFormValidation(paymentSchema, { amount: payableAmount, paymentMethod: selectedMethod, referenceNumber, notes });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!v.submit()) return;
    if (!receiptUrl) {
      setFormError('Add a screenshot of your payment receipt.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!USE_DATABASE) {
        // Browser-storage mode: save a local copy so the admin pages in this browser see it.
        await createPaymentReceipt({
          bookingId: params.id,
          userId: booking?.userId || 'unknown',
          adventureTitle: booking?.adventureTitle || adventure?.title || 'Expedition',
          amount: payableAmount,
          paymentMethod: selectedMethod,
          referenceNumber: referenceNumber.trim(),
          receiptUrl,
          notes: notes.trim(),
        });
      }

      const res = await fetch(`/api/bookings/${params.id}/payment`, {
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
        throw new Error(data.error || 'We couldn’t send your payment proof.');
      }

      setSubmissionSuccess(true);
      // A later, different receipt (e.g. after a rejection) must not reuse this key.
      idempotencyKey.current = newIdempotencyKey();
    } catch (err: any) {
      console.error('Error submitting payment:', err);
      setFormError(`${err?.message || 'We couldn’t send your payment proof.'} Your details are still here. Check your connection and try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center font-manrope">
        <div className="text-center">
          <CreditCard className="w-8 h-8 text-forest mx-auto mb-3" />
          <p className="text-xs font-semibold text-forest">Loading payment details…</p>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope">
        <div className="bg-sand-light border border-forest/15 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-clay mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold text-forest mb-2">Reservation not found</h2>
          <p className="text-sm text-forest/70 mb-6">{error || 'This reservation could not be retrieved.'}</p>
          <Link
            href="/my-bookings"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full bg-forest text-white font-semibold text-xs hover:bg-forest-deep transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand font-manrope text-forest py-8 px-4 sm:px-6 lg:px-8 phone:px-4 phone:pb-0 phone:pt-4">
      <div className="max-w-5xl mx-auto">
        {/* Top bar navigation */}
        <div className="flex items-center justify-between mb-8 phone:hidden">
          <Link
            href={`/bookings/${params.id}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-forest/70 hover:text-forest transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Voucher
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest/10 text-xs font-semibold text-forest">
            <ShieldCheck className="w-4 h-4 text-forest" /> Secure verification portal
          </div>
        </div>

        {submissionSuccess ? (
          <div className="bg-sand-light border border-forest/15 rounded-2xl p-8 sm:p-12 phone:p-5 text-center shadow-sm max-w-xl mx-auto">
            <div className="w-16 h-16 bg-moss rounded-full flex items-center justify-center mx-auto mb-6 text-forest">
              <FileCheck2 className="w-8 h-8" />
            </div>
            <span className="text-xs font-semibold text-clay block mb-2">
              Deposit slip received
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-forest mb-3">
              Payment Submitted for Verification
            </h1>
            <p className="text-sm text-forest/75 leading-relaxed mb-6">
              Thank you. Your reference number <strong className="text-forest font-mono">{referenceNumber}</strong> has been logged. Our expedition coordinator will verify the receipt and confirm your trail slots within 24 hours.
            </p>

            <div className="bg-sand p-4 rounded-2xl mb-8 text-left text-xs space-y-2 border border-forest/10">
              <div className="flex justify-between">
                <span className="text-forest/60">Booking Reference:</span>
                <span className="font-mono font-semibold">{booking.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-forest/60">Amount Submitted:</span>
                <span className="font-semibold">₱{payableAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-forest/60">Method:</span>
                <span className="font-semibold">{selectedMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-forest/60">Status:</span>
                <span className="font-semibold text-amber-700">Pending review</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href={`/bookings/${params.id}`}
                className="phone:flex phone:items-center phone:justify-center phone:text-base py-3 px-6 rounded-full bg-forest text-white font-semibold text-xs hover:bg-forest-deep transition-colors"
              >
                View updated voucher
              </Link>
              <Link
                href="/my-bookings"
                className="phone:flex phone:items-center phone:justify-center phone:text-base py-3 px-6 rounded-full bg-white border border-forest/20 text-forest font-semibold text-xs hover:bg-sand transition-colors"
              >
                My bookings dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 phone:gap-4">
            {/* ── LEFT COLUMN: RESERVATION SUMMARY & PRICING ── */}
            <div className="lg:col-span-5 space-y-6 phone:contents">
              <div className="bg-sand-light border border-forest/15 rounded-2xl p-6 phone:p-4 shadow-sm">
                <span className="text-xs font-semibold text-clay block mb-2">
                  Reservation summary
                </span>
                <h2 className="text-xl font-display font-semibold text-forest mb-1">
                  {booking.adventureTitle}
                </h2>
                <p className="text-xs text-forest/65 mb-4">
                  {adventure?.location || 'Philippines'} • {booking.participantCount || 1} Participant(s)
                </p>

                {/* Booking reference: joiners add it to the transfer note so payments can be matched */}
                <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs text-muted">Booking reference</p>
                    <p className="font-mono text-sm font-semibold text-forest truncate" title={booking.id}>{booking.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(booking.id).then(() => {
                        setRefCopied(true);
                        setTimeout(() => setRefCopied(false), 1500);
                      }).catch(() => {});
                    }}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest/5 transition-colors"
                  >
                    {refCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {refCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="-mt-4 mb-6 text-xs text-muted">Add this to your GCash or bank transfer note.</p>

                {/* Amount Toggle */}
                <div className="mb-6">
                  <label className="text-xs font-semibold text-forest/70 block mb-2">
                    Payment option
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentOption('deposit')}
                      className={`p-3 rounded-2xl text-left border transition-colors ${
                        paymentOption === 'deposit'
                          ? 'border-forest bg-forest text-white shadow-sm'
                          : 'border-forest/15 bg-white text-forest hover:bg-sand'
                      }`}
                    >
                      <div className="text-xs font-semibold opacity-80">50% Deposit</div>
                      <div className="text-lg font-display font-semibold">₱{depositPrice.toLocaleString()}</div>
                      <div className="text-xs opacity-70">Secures reservation slot</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentOption('full')}
                      className={`p-3 rounded-2xl text-left border transition-colors ${
                        paymentOption === 'full'
                          ? 'border-forest bg-forest text-white shadow-sm'
                          : 'border-forest/15 bg-white text-forest hover:bg-sand'
                      }`}
                    >
                      <div className="text-xs font-semibold opacity-80">Full payment</div>
                      <div className="text-lg font-display font-semibold">₱{totalPrice.toLocaleString()}</div>
                      <div className="text-xs opacity-70">Complete booking balance</div>
                    </button>
                  </div>
                </div>

                <div className="border-t border-forest/10 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-forest/70">
                    <span>Base Rate ({booking.participantCount} pax):</span>
                    <span>₱{totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-forest/70">
                    <span>DENR Environmental & Guide Fee:</span>
                    <span className="text-emerald-700 font-semibold">Included</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-forest pt-2 border-t border-forest/10">
                    <span>Amount Due Now:</span>
                    <span className="text-base text-forest">₱{payableAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Safety notice card */}
              <div className="bg-forest text-white rounded-2xl p-6 phone:!m-0 phone:order-last phone:p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2 text-moss">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-xs font-semibold">BNR Booking Guarantee</span>
                </div>
                <p className="text-xs text-white/80 leading-relaxed">
                  All downpayments are 100% refundable or rebookable in the event of severe weather advisories or DENR trail closures.
                </p>
              </div>
            </div>

            {/* ── RIGHT COLUMN: PAYMENT METHODS & SLIP UPLOAD ── */}
            <div className="lg:col-span-7">
              <form id="payment-form" onSubmit={handleSubmit} noValidate className="bg-sand-light border border-forest/15 rounded-2xl p-6 sm:p-8 phone:p-4 shadow-sm space-y-6">
                <div>
                  <span className="text-xs font-semibold text-clay block mb-1">Step 1 of 2</span>
                  <h3 className="text-lg font-display font-semibold text-forest">
                    Send <span className="tabular-nums">₱{payableAmount.toLocaleString()}</span>
                  </h3>
                </div>

                {/* Payment channel: one row of choices, one account card */}
                {PAYMENT_ACCOUNTS.length === 0 ? (
                  <p className="text-sm text-muted">Loading payment details…</p>
                ) : (
                  (() => {
                    const acct = PAYMENT_ACCOUNTS.find((a) => a.id === selectedMethod) || PAYMENT_ACCOUNTS[0];
                    return (
                      <div className="space-y-3">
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

                        <div className="rounded-2xl border border-forest/15 bg-white divide-y divide-forest/10">
                          <div className="px-4 py-3">
                            <p className="text-xs text-muted">Account name</p>
                            <p className="text-sm font-semibold text-forest">{acct.accountName}</p>
                          </div>
                          <div className="flex items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-0">
                              <p className="text-xs text-muted">{acct.kind === 'wallet' ? 'Mobile number' : 'Account number'}</p>
                              <p className="font-mono text-base font-semibold text-forest tabular-nums truncate">{acct.number}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(acct.number.replace(/\s/g, ''), acct.id)}
                              className="shrink-0 inline-flex items-center gap-1 rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest/5 transition-colors"
                            >
                              {copiedKey === acct.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedKey === acct.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <div className="px-4 py-4 flex justify-center">
                            {acct.qrUrl ? (
                              <img
                                src={acct.qrUrl}
                                alt={`${acct.label} QR code for ${acct.accountName}`}
                                className="w-44 h-44 rounded-xl bg-white p-1.5 border border-forest/10"
                              />
                            ) : (
                              // Placeholder until the real QR image is added in admin settings. Not scannable on purpose.
                              <div className="w-44 h-44 rounded-xl border-2 border-dashed border-forest/20 grid place-items-center text-center p-3">
                                <div>
                                  <QrCode className="w-10 h-10 mx-auto text-forest/30" />
                                  <p className="mt-2 text-xs font-semibold text-forest/60">{acct.label} QR code</p>
                                  <p className="text-2xs text-muted">Use the number above for now</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                )}

                {/* Step 2: Upload Proof & Enter Ref */}
                <div className="pt-2">
                  <span className="text-xs font-semibold text-clay block mb-1">
                    Step 2 of 2
                  </span>
                  <h3 className="text-lg font-display font-semibold text-forest mb-1">
                    Upload deposit slip & reference
                  </h3>
                  <p className="text-xs text-forest/70 mb-4">
                    Attach your transfer screenshot and type the transaction reference number.
                  </p>

                  <div className="space-y-4">
                    {/* Reference # */}
                    <div>
                      <label className="text-xs font-semibold text-forest/75 block mb-1.5">
                        Transaction Reference Number *
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        autoCapitalize="characters"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="e.g. 1002 9384 1928 or BDO-08129"
                        value={referenceNumber}
                        maxLength={40}
                        {...v.field('referenceNumber')}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl border border-forest/20 bg-white font-mono text-sm text-forest placeholder-forest/35 focus:outline-none focus:ring-2 focus:ring-forest"
                      />
                      <FieldError {...v.errorProps('referenceNumber')} />
                    </div>

                    {/* Receipt Upload Dropzone */}
                    <div>
                      <p className="text-xs font-semibold text-forest/75 mb-1.5">
                        Screenshot / Deposit Slip Receipt *
                      </p>

                      <div className="relative border-2 border-dashed border-forest/20 hover:border-forest/40 rounded-2xl p-6 text-center bg-white transition-colors">
                        {receiptUrl ? (
                          <div className="space-y-3">
                            <img
                              src={receiptUrl}
                              alt="Payment Proof Preview"
                              className="w-full max-h-72 object-contain rounded-xl border border-forest/10 mx-auto bg-sand"
                            />
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Receipt attached
                              </span>
                              <button
                                type="button"
                                onClick={() => setReceiptUrl('')}
                                className="text-xs phone:text-sm text-red-600 hover:underline ml-2"
                              >
                                Change
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="cursor-pointer block">
                            <UploadCloud className="w-8 h-8 text-forest/40 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-forest mb-1">
                              Tap to add your receipt screenshot
                            </p>
                            <p className="text-xs text-forest/50">
                              {uploading ? 'Adding your receipt…' : 'JPG or PNG screenshot'}
                            </p>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="text-xs font-semibold text-forest/75 block mb-1.5">
                        Additional Notes (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sent via cousin's GCash account (Maria Cruz)"
                        value={notes}
                        maxLength={500}
                        {...v.field('notes')}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-xs text-forest placeholder-forest/35 focus:outline-none focus:ring-2 focus:ring-forest"
                      />
                      <FieldError {...v.errorProps('notes')} />
                    </div>
                  </div>
                </div>

                {formError && (
                  <p ref={errorRef} role="alert" className="phone:scroll-mb-28 flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || uploading}
                  className="phone:hidden w-full py-4 rounded-full bg-forest hover:bg-forest-deep text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>Submitting Verification…</>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-moss" />
                      Submit Payment For Verification (₱{payableAmount.toLocaleString()})
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Phone: amount and submit stay pinned at the bottom */}
        {!submissionSuccess && (
          <div className="action-bar hidden phone:flex mt-4">
            <p className="leading-tight">
              <span className="block text-xs text-muted">{paymentOption === 'deposit' ? 'Deposit' : 'Full payment'}</span>
              <span className="font-display text-xl font-semibold tabular-nums">₱{payableAmount.toLocaleString()}</span>
            </p>
            <button
              type="submit"
              form="payment-form"
              disabled={isSubmitting || uploading}
              className="flex-1 bg-forest font-semibold text-white disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting…' : 'Submit payment'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
