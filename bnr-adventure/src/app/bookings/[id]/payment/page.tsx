'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Building2,
  Smartphone,
  Info
} from 'lucide-react';
import { Booking, Adventure, PaymentMethod } from '@/types';
import { getAdventureById, getBookingById, createPaymentReceipt } from '@/lib/db';

export default function BookingPaymentPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('gcash');
  const [paymentOption, setPaymentOption] = useState<'deposit' | 'full'>('deposit');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?redirect=/bookings/${params.id}/payment`);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseDemoReceipt = () => {
    setReceiptUrl('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&fit=crop');
    if (!referenceNumber) {
      const prefix = selectedMethod === 'gcash' ? 'GCASH' : selectedMethod === 'maya' ? 'MAYA' : 'BANK';
      setReferenceNumber(`${prefix}-${Math.floor(10000000 + Math.random() * 90000000)}`);
    }
  };

  const totalPrice = booking?.price || 2500;
  const depositPrice = Math.round(totalPrice * 0.5);
  const payableAmount = paymentOption === 'deposit' ? depositPrice : totalPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceNumber.trim()) {
      alert('Please enter your transaction reference number.');
      return;
    }
    if (!receiptUrl) {
      alert('Please upload a screenshot of your payment receipt or use the demo receipt.');
      return;
    }

    setIsSubmitting(true);
    try {
      const userStr = localStorage.getItem('bnr-current-user');
      const currentUser = userStr ? JSON.parse(userStr) : null;

      // Persist via local db
      await createPaymentReceipt({
        bookingId: params.id,
        userId: currentUser?.id || booking?.userId || 'unknown',
        adventureTitle: booking?.adventureTitle || adventure?.title || 'Expedition',
        amount: payableAmount,
        paymentMethod: selectedMethod,
        referenceNumber: referenceNumber.trim(),
        receiptUrl,
        notes: notes.trim(),
        status: 'submitted',
      });

      // Also dispatch to API endpoint if online
      try {
        await fetch(`/api/bookings/${params.id}/payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser?.id,
            adventureTitle: booking?.adventureTitle,
            amount: payableAmount,
            paymentMethod: selectedMethod,
            referenceNumber: referenceNumber.trim(),
            receiptUrl,
            notes: notes.trim(),
          }),
        });
      } catch (e) {
        // Safe to ignore if server memory sync fallback operates
      }

      setSubmissionSuccess(true);
    } catch (err) {
      console.error('Error submitting payment:', err);
      alert('An error occurred while submitting payment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center font-manrope">
        <div className="text-center">
          <CreditCard className="w-8 h-8 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-xs font-bold uppercase tracking-widest text-[#183a2b]">Loading Payment Portal...</p>
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4 font-manrope">
        <div className="bg-[#faf8f5] border border-[#183a2b]/15 rounded-3xl p-8 max-w-md w-full text-center shadow-lg">
          <AlertCircle className="w-12 h-12 text-[#c56a43] mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold text-[#183a2b] mb-2">Reservation Not Found</h2>
          <p className="text-sm text-[#183a2b]/70 mb-6">{error || 'This reservation could not be retrieved.'}</p>
          <Link
            href="/my-bookings"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full bg-[#183a2b] text-white font-semibold text-xs tracking-wider uppercase hover:bg-[#10271c] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e6] font-manrope text-[#183a2b] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Top bar navigation */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href={`/bookings/${params.id}`}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#183a2b]/70 hover:text-[#183a2b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Voucher
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#183a2b]/10 text-xs font-semibold text-[#183a2b]">
            <ShieldCheck className="w-4 h-4 text-[#183a2b]" /> Secure Verification Portal
          </div>
        </div>

        {submissionSuccess ? (
          <div className="bg-[#faf8f5] border border-[#183a2b]/15 rounded-3xl p-8 sm:p-12 text-center shadow-xl max-w-xl mx-auto">
            <div className="w-16 h-16 bg-[#d7dfc8] rounded-full flex items-center justify-center mx-auto mb-6 text-[#183a2b]">
              <FileCheck2 className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#c56a43] block mb-2">
              Deposit Slip Received
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#183a2b] mb-3">
              Payment Submitted for Verification
            </h1>
            <p className="text-sm text-[#183a2b]/75 leading-relaxed mb-6">
              Thank you! Your reference number <strong className="text-[#183a2b] font-mono">{referenceNumber}</strong> has been logged. Our expedition coordinator will verify the receipt and confirm your trail slots within 24 hours.
            </p>

            <div className="bg-[#f4f0e6] p-4 rounded-2xl mb-8 text-left text-xs space-y-2 border border-[#183a2b]/10">
              <div className="flex justify-between">
                <span className="text-[#183a2b]/60">Booking Reference:</span>
                <span className="font-mono font-bold">{booking.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#183a2b]/60">Amount Submitted:</span>
                <span className="font-bold">₱{payableAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#183a2b]/60">Method:</span>
                <span className="font-bold uppercase">{selectedMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#183a2b]/60">Status:</span>
                <span className="font-bold text-amber-700">Pending Review</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href={`/bookings/${params.id}`}
                className="py-3 px-6 rounded-full bg-[#183a2b] text-white font-semibold text-xs uppercase tracking-wider hover:bg-[#10271c] transition-colors"
              >
                View Updated Voucher
              </Link>
              <Link
                href="/my-bookings"
                className="py-3 px-6 rounded-full bg-white border border-[#183a2b]/20 text-[#183a2b] font-semibold text-xs uppercase tracking-wider hover:bg-[#f4f0e6] transition-colors"
              >
                My Bookings Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* ── LEFT COLUMN: RESERVATION SUMMARY & PRICING ── */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#faf8f5] border border-[#183a2b]/15 rounded-3xl p-6 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block mb-2">
                  Reservation Summary
                </span>
                <h2 className="text-xl font-display font-bold text-[#183a2b] mb-1">
                  {booking.adventureTitle}
                </h2>
                <p className="text-xs text-[#183a2b]/65 mb-4">
                  {adventure?.location || 'Philippines'} • {booking.participantCount || 1} Participant(s)
                </p>

                <div className="p-3 bg-[#f4f0e6] rounded-2xl border border-[#183a2b]/10 mb-6 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#183a2b]/70">
                    <Clock className="w-3.5 h-3.5 text-[#c56a43]" /> Slot Hold Timer:
                  </span>
                  <span className="font-mono font-bold text-[#c56a43]">47h : 59m : 20s</span>
                </div>

                {/* Amount Toggle */}
                <div className="mb-6">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/70 block mb-2">
                    Payment Option
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentOption('deposit')}
                      className={`p-3 rounded-2xl text-left border transition-all ${
                        paymentOption === 'deposit'
                          ? 'border-[#183a2b] bg-[#183a2b] text-white shadow-sm'
                          : 'border-[#183a2b]/15 bg-white text-[#183a2b] hover:bg-[#f4f0e6]'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-widest opacity-80">50% Deposit</div>
                      <div className="text-lg font-display font-bold">₱{depositPrice.toLocaleString()}</div>
                      <div className="text-[10px] opacity-70">Secures reservation slot</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentOption('full')}
                      className={`p-3 rounded-2xl text-left border transition-all ${
                        paymentOption === 'full'
                          ? 'border-[#183a2b] bg-[#183a2b] text-white shadow-sm'
                          : 'border-[#183a2b]/15 bg-white text-[#183a2b] hover:bg-[#f4f0e6]'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-widest opacity-80">Full Payment</div>
                      <div className="text-lg font-display font-bold">₱{totalPrice.toLocaleString()}</div>
                      <div className="text-[10px] opacity-70">Complete booking balance</div>
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#183a2b]/10 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#183a2b]/70">
                    <span>Base Rate ({booking.participantCount} pax):</span>
                    <span>₱{totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[#183a2b]/70">
                    <span>DENR Environmental & Guide Fee:</span>
                    <span className="text-emerald-700 font-semibold">Included</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#183a2b] pt-2 border-t border-[#183a2b]/10">
                    <span>Amount Due Now:</span>
                    <span className="text-base text-[#183a2b]">₱{payableAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Safety notice card */}
              <div className="bg-[#183a2b] text-white rounded-3xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-2 text-[#d7dfc8]">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase tracking-widest">BNR Booking Guarantee</span>
                </div>
                <p className="text-xs text-white/80 leading-relaxed">
                  All downpayments are 100% refundable or rebookable in the event of severe weather advisories or DENR trail closures.
                </p>
              </div>
            </div>

            {/* ── RIGHT COLUMN: PAYMENT METHODS & SLIP UPLOAD ── */}
            <div className="lg:col-span-7">
              <form onSubmit={handleSubmit} className="bg-[#faf8f5] border border-[#183a2b]/15 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block mb-1">
                    Step 1 of 2
                  </span>
                  <h3 className="text-lg font-display font-bold text-[#183a2b]">
                    Choose Official Payment Channel
                  </h3>
                  <p className="text-xs text-[#183a2b]/70">
                    Send exactly <strong className="text-[#183a2b]">₱{payableAmount.toLocaleString()}</strong> to the official account below:
                  </p>
                </div>

                {/* Method Tabs */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'gcash', label: 'GCash', icon: Smartphone },
                    { id: 'maya', label: 'Maya', icon: Smartphone },
                    { id: 'bdo', label: 'BDO', icon: Building2 },
                    { id: 'bpi', label: 'BPI', icon: Building2 },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedMethod(id as PaymentMethod)}
                      className={`py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 border text-xs font-semibold transition-all ${
                        selectedMethod === id
                          ? 'border-[#183a2b] bg-[#183a2b] text-white shadow-sm'
                          : 'border-[#183a2b]/15 bg-white text-[#183a2b] hover:bg-[#f4f0e6]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {/* Account Details Box */}
                <div className="bg-[#f4f0e6] border border-[#183a2b]/10 rounded-2xl p-4 sm:p-5">
                  {selectedMethod === 'gcash' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#183a2b]/60">GCash Receiver</p>
                          <p className="text-sm font-bold text-[#183a2b]">Ray M. (Biyahe Ni Ray)</p>
                        </div>
                        <div className="px-2 py-1 bg-blue-600/10 text-blue-800 rounded-md text-[10px] font-bold">Express Send</div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-[#183a2b]/10">
                        <span className="font-mono font-bold text-sm text-[#183a2b]">0917 849 2831</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('09178492831', 'gcash')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#183a2b]/10 hover:bg-[#183a2b]/20 text-[#183a2b] text-xs font-semibold transition-colors"
                        >
                          {copiedKey === 'gcash' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === 'gcash' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedMethod === 'maya' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#183a2b]/60">Maya Merchant / Wallet</p>
                          <p className="text-sm font-bold text-[#183a2b]">Biyahe Ni Ray Inc.</p>
                        </div>
                        <div className="px-2 py-1 bg-emerald-600/10 text-emerald-800 rounded-md text-[10px] font-bold">Maya QR / Send</div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-[#183a2b]/10">
                        <span className="font-mono font-bold text-sm text-[#183a2b]">0918 732 9401</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('09187329401', 'maya')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#183a2b]/10 hover:bg-[#183a2b]/20 text-[#183a2b] text-xs font-semibold transition-colors"
                        >
                          {copiedKey === 'maya' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === 'maya' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedMethod === 'bdo' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#183a2b]/60">BDO Unibank (Checking/Savings)</p>
                          <p className="text-sm font-bold text-[#183a2b]">Biyahe Ni Ray Travel & Tours</p>
                        </div>
                        <div className="px-2 py-1 bg-amber-600/10 text-amber-800 rounded-md text-[10px] font-bold">Bank Transfer</div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-[#183a2b]/10">
                        <span className="font-mono font-bold text-sm text-[#183a2b]">0049 8102 3847</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('004981023847', 'bdo')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#183a2b]/10 hover:bg-[#183a2b]/20 text-[#183a2b] text-xs font-semibold transition-colors"
                        >
                          {copiedKey === 'bdo' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === 'bdo' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedMethod === 'bpi' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#183a2b]/60">Bank of the Philippine Islands (BPI)</p>
                          <p className="text-sm font-bold text-[#183a2b]">Biyahe Ni Ray Tours</p>
                        </div>
                        <div className="px-2 py-1 bg-red-600/10 text-red-800 rounded-md text-[10px] font-bold">Bank Transfer</div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-[#183a2b]/10">
                        <span className="font-mono font-bold text-sm text-[#183a2b]">2940 1829 34</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('2940182934', 'bpi')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#183a2b]/10 hover:bg-[#183a2b]/20 text-[#183a2b] text-xs font-semibold transition-colors"
                        >
                          {copiedKey === 'bpi' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === 'bpi' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2: Upload Proof & Enter Ref */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block mb-1">
                    Step 2 of 2
                  </span>
                  <h3 className="text-lg font-display font-bold text-[#183a2b] mb-1">
                    Upload Deposit Slip & Reference
                  </h3>
                  <p className="text-xs text-[#183a2b]/70 mb-4">
                    Attach your transfer screenshot and type the transaction reference number.
                  </p>

                  <div className="space-y-4">
                    {/* Reference # */}
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                        Transaction Reference Number *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 1002 9384 1928 or BDO-08129"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl border border-[#183a2b]/20 bg-white font-mono text-sm text-[#183a2b] placeholder-[#183a2b]/35 focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                      />
                    </div>

                    {/* Receipt Upload Dropzone */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75">
                          Screenshot / Deposit Slip Receipt *
                        </label>
                        <button
                          type="button"
                          onClick={handleUseDemoReceipt}
                          className="text-[11px] font-bold text-[#c56a43] hover:underline"
                        >
                          + Use Demo Receipt
                        </button>
                      </div>

                      <div className="relative border-2 border-dashed border-[#183a2b]/20 hover:border-[#183a2b]/40 rounded-2xl p-6 text-center bg-white transition-colors">
                        {receiptUrl ? (
                          <div className="space-y-3">
                            <img
                              src={receiptUrl}
                              alt="Payment Proof Preview"
                              className="w-full h-40 object-cover rounded-xl border border-[#183a2b]/10 mx-auto"
                            />
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Receipt Attached
                              </span>
                              <button
                                type="button"
                                onClick={() => setReceiptUrl('')}
                                className="text-xs text-red-600 hover:underline ml-2"
                              >
                                Change
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="cursor-pointer block">
                            <UploadCloud className="w-8 h-8 text-[#183a2b]/40 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-[#183a2b] mb-1">
                              Click to upload receipt screenshot
                            </p>
                            <p className="text-[10px] text-[#183a2b]/50">
                              PNG, JPG, or PDF up to 5MB
                            </p>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                        Additional Notes (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sent via cousin's GCash account (Maria Cruz)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white text-xs text-[#183a2b] placeholder-[#183a2b]/35 focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold text-xs uppercase tracking-widest transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>Submitting Verification...</>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-[#d7dfc8]" />
                      Submit Payment For Verification (₱{payableAmount.toLocaleString()})
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
