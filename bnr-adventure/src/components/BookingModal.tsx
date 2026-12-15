'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Adventure, PaymentMethod } from '@/types';
import { createPaymentReceipt, upsertBookingLocal } from '@/lib/db';
import {
  X,
  Calendar,
  Users,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Check,
  Copy,
  UploadCloud,
  Smartphone,
  Building2,
  RefreshCw,
} from 'lucide-react';

interface BookingModalProps {
  adventure: Adventure | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

type ModalStep = 1 | 2 | 3;

export default function BookingModal({
  adventure,
  isOpen,
  onClose,
  currentUser,
}: BookingModalProps) {
  const router = useRouter();

  // Stepper: 1 = Booking Details, 2 = Payment, 3 = Success
  const [step, setStep] = useState<ModalStep>(1);

  // Step 1: Booking Details
  const [date, setDate] = useState('');
  const [participantCount, setParticipantCount] = useState(1);
  const [participantNames, setParticipantNames] = useState<string[]>(['']);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  // Step 2: Payment
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('gcash');
  const [paymentOption, setPaymentOption] = useState<'deposit' | 'full'>('deposit');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Loading & Error Modal
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<'booking' | 'payment' | null>(null);

  // Reset modal state when opened/closed
  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setDate('');
      setParticipantCount(1);
      setParticipantNames(['']);
      setCreatedBookingId(null);
      setSelectedMethod('gcash');
      setPaymentOption('deposit');
      setReferenceNumber('');
      setReceiptUrl('');
      setErrorMessage(null);
      setLastAction(null);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen || !adventure) return null;

  const pricePerPax = adventure.price || 0;
  const totalPrice = pricePerPax * participantCount;
  const depositPrice = Math.round(totalPrice * 0.5);
  const payableAmount = paymentOption === 'deposit' ? depositPrice : totalPrice;

  const handleParticipantChange = (count: number) => {
    const validCount = Math.max(1, Math.min(count, adventure.maxParticipants || 15));
    setParticipantCount(validCount);

    const newNames = [...participantNames];
    if (validCount > newNames.length) {
      for (let i = newNames.length; i < validCount; i++) {
        newNames.push('');
      }
    } else {
      newNames.splice(validCount);
    }
    setParticipantNames(newNames);
  };

  const handleNameChange = (index: number, val: string) => {
    const updated = [...participantNames];
    updated[index] = val;
    setParticipantNames(updated);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setReceiptUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleUseDemoReceipt = () => {
    setReceiptUrl('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&fit=crop');
    if (!referenceNumber) {
      const prefix =
        selectedMethod === 'gcash' ? 'GCASH' : selectedMethod === 'maya' ? 'MAYA' : 'BANK';
      setReferenceNumber(`${prefix}-${Math.floor(10000000 + Math.random() * 90000000)}`);
    }
  };

  const submitBooking = async () => {
    if (!currentUser) {
      setLastAction('booking');
      setErrorMessage('Please log in before booking an adventure.');
      return;
    }

    if (!date) {
      setLastAction('booking');
      setErrorMessage('Please pick your desired departure date.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const userId = currentUser.id;
    const mainName = currentUser.name || 'Explorer';
    const cleanedNames = participantNames.map((name, i) =>
      name.trim() !== '' ? name.trim() : i === 0 ? mainName : `Traveler ${i + 1}`
    );

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          adventureId: adventure.id,
          adventureTitle: adventure.title,
          participantNames: cleanedNames,
          participantCount,
          date,
          price: totalPrice,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to confirm booking at this moment.');
      }

      // Persist booking into client storage & move to Payment Modal step (do NOT redirect yet)
      await upsertBookingLocal(data);
      setCreatedBookingId(data.id);
      setStep(2);
    } catch (err: any) {
      setLastAction('booking');
      setErrorMessage(err?.message || 'Something went wrong while securing your spot.');
    } finally {
      setLoading(false);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitBooking();
  };

  const submitPayment = async () => {
    if (!createdBookingId) return;

    if (!referenceNumber.trim()) {
      setLastAction('payment');
      setErrorMessage('Please enter your transaction reference number.');
      return;
    }

    if (!receiptUrl) {
      setLastAction('payment');
      setErrorMessage('Please upload a payment receipt screenshot or use the demo receipt.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      await createPaymentReceipt({
        bookingId: createdBookingId,
        userId: currentUser?.id || 'unknown',
        adventureTitle: adventure.title,
        amount: payableAmount,
        paymentMethod: selectedMethod,
        referenceNumber: referenceNumber.trim(),
        receiptUrl,
        status: 'submitted',
      });

      const res = await fetch(`/api/bookings/${createdBookingId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id,
          adventureTitle: adventure.title,
          amount: payableAmount,
          paymentMethod: selectedMethod,
          referenceNumber: referenceNumber.trim(),
          receiptUrl,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Payment submission failed.');
      }

      // Payment succeeded -> show Success step then redirect to /my-bookings
      setStep(3);
      setTimeout(() => {
        onClose();
        router.push('/my-bookings');
      }, 1500);
    } catch (err: any) {
      setLastAction('payment');
      setErrorMessage(err?.message || 'Failed to submit payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPayment();
  };

  const handleRetry = () => {
    setErrorMessage(null);
    if (lastAction === 'booking') {
      submitBooking();
    } else if (lastAction === 'payment') {
      submitPayment();
    }
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 font-manrope"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#f4f0e6] rounded-[28px] overflow-hidden shadow-2xl border border-white/60 flex flex-col max-h-[90vh]">
        {/* Header + Stepper */}
        <div className="relative bg-[#183a2b] text-white p-6 shrink-0 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-white/75 text-xs mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#d7dfc8]" />
                <span>{adventure.location}</span>
                <span>·</span>
                <Clock className="w-3.5 h-3.5 text-[#d7dfc8]" />
                <span>{Math.round(adventure.duration / 60)}h</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-white">
                {adventure.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3-Step Stepper */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            {[
              { num: 1, label: 'Booking Details' },
              { num: 2, label: 'Payment' },
              { num: 3, label: 'Confirmation' },
            ].map((item, idx) => {
              const isCompleted = step > item.num;
              const isCurrent = step === item.num;
              return (
                <div key={item.num} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                        isCompleted
                          ? 'bg-emerald-400 text-[#10271c]'
                          : isCurrent
                          ? 'bg-[#d7dfc8] text-[#183a2b]'
                          : 'bg-white/15 text-white/60'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.num}
                    </div>
                    <span
                      className={`text-xs font-semibold hidden sm:inline ${
                        isCurrent || isCompleted ? 'text-white' : 'text-white/55'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`flex-1 h-0.5 mx-2.5 rounded-full ${
                        step > item.num ? 'bg-emerald-400' : 'bg-white/15'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── STEP 1: BOOKING DETAILS FORM ── */}
        {step === 1 && (
          <form onSubmit={handleBookingSubmit} className="overflow-y-auto p-6 sm:p-8 space-y-5 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Departure Date *
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    min={minDate}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Travelers
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={participantCount}
                    onChange={(e) => handleParticipantChange(parseInt(e.target.value) || 1)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] appearance-none"
                  >
                    {Array.from(
                      { length: Math.min(10, adventure.maxParticipants || 15) },
                      (_, i) => i + 1
                    ).map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'Traveler' : 'Travelers'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b]">
                Participant Names
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {participantNames.map((pName, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={pName}
                    placeholder={
                      idx === 0
                        ? currentUser?.name
                          ? `${currentUser.name} (Lead)`
                          : 'Lead Explorer Name'
                        : `Companion ${idx + 1} Name`
                    }
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-white border border-[#183a2b]/20 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
                  />
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#183a2b]/5 border border-[#183a2b]/15 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#667068] font-medium">Total Package Amount</p>
                <p className="text-[11px] text-[#667068]">
                  ₱{pricePerPax.toLocaleString()} × {participantCount} traveler
                  {participantCount > 1 ? 's' : ''}
                </p>
              </div>
              <span className="font-display text-2xl font-bold text-[#183a2b]">
                ₱{totalPrice.toLocaleString()}
              </span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#183a2b]/10">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 rounded-full text-xs font-bold text-[#667068] hover:bg-black/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold hover:bg-[#204937] transition-all shadow-md disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#d7dfc8]" />
                    <span>Confirm &amp; Proceed to Payment</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ── STEP 2: PAYMENT MODAL VIEW ── */}
        {step === 2 && (
          <form onSubmit={handlePaymentSubmit} className="overflow-y-auto p-6 sm:p-8 space-y-4 flex-1 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentOption('deposit')}
                className={`p-3 rounded-2xl text-left border transition-all ${
                  paymentOption === 'deposit'
                    ? 'border-[#183a2b] bg-[#183a2b] text-white'
                    : 'border-[#183a2b]/15 bg-white text-[#183a2b]'
                }`}
              >
                <div className="text-[10px] uppercase font-bold opacity-80">50% Deposit</div>
                <div className="font-display text-lg font-bold">₱{depositPrice.toLocaleString()}</div>
              </button>
              <button
                type="button"
                onClick={() => setPaymentOption('full')}
                className={`p-3 rounded-2xl text-left border transition-all ${
                  paymentOption === 'full'
                    ? 'border-[#183a2b] bg-[#183a2b] text-white'
                    : 'border-[#183a2b]/15 bg-white text-[#183a2b]'
                }`}
              >
                <div className="text-[10px] uppercase font-bold opacity-80">Full Payment</div>
                <div className="font-display text-lg font-bold">₱{totalPrice.toLocaleString()}</div>
              </button>
            </div>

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
                  className={`py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 border font-semibold ${
                    selectedMethod === id
                      ? 'border-[#183a2b] bg-[#183a2b] text-white'
                      : 'border-[#183a2b]/15 bg-white text-[#183a2b]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-[#183a2b]/15 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#667068] block">
                  {selectedMethod.toUpperCase()} Account
                </span>
                <span className="font-mono font-bold text-sm text-[#183a2b]">
                  {selectedMethod === 'gcash'
                    ? '0917 849 2831'
                    : selectedMethod === 'maya'
                    ? '0918 732 9401'
                    : selectedMethod === 'bdo'
                    ? '0049 8102 3847'
                    : '2940 1829 34'}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(
                    selectedMethod === 'gcash'
                      ? '09178492831'
                      : selectedMethod === 'maya'
                      ? '09187329401'
                      : selectedMethod === 'bdo'
                      ? '004981023847'
                      : '2940182934',
                    selectedMethod
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f4f0e6] text-[#183a2b] font-semibold"
              >
                {copiedKey === selectedMethod ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === selectedMethod ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-[#183a2b] block mb-1">
                Transaction Reference Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. GCASH-10293847"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#183a2b]/20 bg-white font-mono text-[#183a2b]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold uppercase tracking-wider text-[#183a2b]">
                  Receipt Screenshot *
                </label>
                <button
                  type="button"
                  onClick={handleUseDemoReceipt}
                  className="font-bold text-[#c56a43] hover:underline"
                >
                  + Use Demo Receipt
                </button>
              </div>
              <div className="border-2 border-dashed border-[#183a2b]/20 rounded-2xl p-4 text-center bg-white">
                {receiptUrl ? (
                  <div className="space-y-2">
                    <img
                      src={receiptUrl}
                      alt="Receipt Preview"
                      className="w-full h-32 object-cover rounded-xl mx-auto"
                    />
                    <button
                      type="button"
                      onClick={() => setReceiptUrl('')}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Change File
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <UploadCloud className="w-6 h-6 text-[#183a2b]/40 mx-auto mb-1" />
                    <span className="font-semibold text-[#183a2b] block">
                      Click to upload receipt
                    </span>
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

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#183a2b]/10">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#d7dfc8]" />
                {loading
                  ? 'Submitting Payment...'
                  : `Submit Payment (₱${payableAmount.toLocaleString()})`}
              </button>
            </div>
          </form>
        )}

        {/* ── STEP 3: SUCCESS MODAL VIEW ── */}
        {step === 3 && (
          <div className="p-8 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-display text-2xl font-bold text-[#183a2b]">
              Booking &amp; Payment Confirmed!
            </h3>
            <p className="text-xs text-[#667068] max-w-sm mx-auto leading-relaxed">
              Your reservation and payment reference{' '}
              <span className="font-mono font-bold text-[#183a2b]">{referenceNumber}</span> have been submitted. Redirecting to My Bookings...
            </p>
          </div>
        )}
      </div>

      {/* ── ERROR MODAL OVERLAY ── */}
      {errorMessage && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#faf8f5] rounded-3xl border border-rose-200 p-7 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#183a2b]">
                Action Could Not Complete
              </h3>
              <p className="text-xs text-[#667068] mt-1.5 leading-relaxed">{errorMessage}</p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="flex-1 py-2.5 rounded-full border border-[#183a2b]/20 bg-white text-[#183a2b] text-xs font-bold uppercase tracking-wider"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="flex-1 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
