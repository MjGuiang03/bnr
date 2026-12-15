'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Users,
  Mountain,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Copy,
  Check,
  UploadCloud,
  Smartphone,
  Building2,
  ShieldCheck,
  X,
  RefreshCw,
} from 'lucide-react';
import { getAdventureById, createPaymentReceipt, upsertBookingLocal } from '@/lib/db';
import { Adventure, PaymentMethod } from '@/types';

type BookingStep = 1 | 2 | 3;

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loadingAdventure, setLoadingAdventure] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Stepper state: 1 = Booking Details, 2 = Payment, 3 = Confirmation
  const [step, setStep] = useState<BookingStep>(1);

  // Step 1: Booking form state
  const [date, setDate] = useState('');
  const [participantCount, setParticipantCount] = useState(1);
  const [participantNames, setParticipantNames] = useState<string[]>(['']);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  // Step 2: Payment Modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('gcash');
  const [paymentOption, setPaymentOption] = useState<'deposit' | 'full'>('deposit');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Step 3: Result Modals
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<'booking' | 'payment' | null>(null);

  const adventureId = params?.id as string;

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {}
    }

    if (adventureId) {
      getAdventureById(adventureId)
        .then((adv) => {
          if (adv) setAdventure(adv);
        })
        .finally(() => setLoadingAdventure(false));
    }
  }, [adventureId]);

  const pricePerPax = adventure?.price || 0;
  const totalPrice = pricePerPax * participantCount;
  const depositPrice = Math.round(totalPrice * 0.5);
  const payableAmount = paymentOption === 'deposit' ? depositPrice : totalPrice;

  const handleParticipantChange = (count: number) => {
    const validCount = Math.max(1, Math.min(count, adventure?.maxParticipants || 15));
    setParticipantCount(validCount);

    const newNames = [...participantNames];
    if (validCount > newNames.length) {
      for (let i = newNames.length; i < validCount; i++) newNames.push('');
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

  const processBooking = async () => {
    if (!currentUser) {
      setLastFailedAction('booking');
      setErrorModalMessage('Please log in to your account before confirming your reservation.');
      return;
    }
    if (!date) {
      setLastFailedAction('booking');
      setErrorModalMessage('Please choose your preferred departure date.');
      return;
    }

    setSubmittingBooking(true);
    const mainName = currentUser.name || 'Explorer';
    const cleanedNames = participantNames.map((name, i) =>
      name.trim() !== '' ? name.trim() : i === 0 ? mainName : `Traveler ${i + 1}`
    );

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          adventureId,
          adventureTitle: adventure?.title || 'Mountain Adventure',
          participantNames: cleanedNames,
          participantCount,
          date,
          price: totalPrice,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create your booking.');

      await upsertBookingLocal(data);
      setCreatedBookingId(data.id);
      setStep(2);
      setIsPaymentModalOpen(true);
    } catch (err: any) {
      setLastFailedAction('booking');
      setErrorModalMessage(err?.message || 'An error occurred while creating your booking.');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processBooking();
  };

  const processPayment = async () => {
    if (!createdBookingId) return;
    if (!referenceNumber.trim()) {
      setLastFailedAction('payment');
      setErrorModalMessage('Please enter your transaction reference number.');
      return;
    }
    if (!receiptUrl) {
      setLastFailedAction('payment');
      setErrorModalMessage('Please upload a payment receipt screenshot or use the demo receipt.');
      return;
    }

    setSubmittingPayment(true);
    try {
      await createPaymentReceipt({
        bookingId: createdBookingId,
        userId: currentUser?.id || 'unknown',
        adventureTitle: adventure?.title || 'Expedition',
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
          adventureTitle: adventure?.title,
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

      setIsPaymentModalOpen(false);
      setStep(3);
      setIsSuccessModalOpen(true);
      setTimeout(() => {
        router.push('/my-bookings');
      }, 1500);
    } catch (err: any) {
      setLastFailedAction('payment');
      setErrorModalMessage(err?.message || 'Failed to submit payment. Please try again.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processPayment();
  };

  const handleRetry = () => {
    setErrorModalMessage(null);
    if (lastFailedAction === 'booking') {
      processBooking();
    } else if (lastFailedAction === 'payment') {
      setIsPaymentModalOpen(true);
    }
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  if (loadingAdventure) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
        <div className="text-center">
          <Mountain className="w-10 h-10 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-sm font-semibold text-[#183a2b]">Loading...</p>
        </div>
      </div>
    );
  }

  if (!adventure) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#183a2b]/15 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-[#c56a43] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#183a2b] mb-2">Expedition Not Found</h2>
          <Link
            href="/home"
            className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e] font-manrope py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Minimal Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href={`/adventures/${adventure.id}`}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 hover:text-[#183a2b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Details
          </Link>
          <span className="font-display font-semibold text-sm text-[#183a2b]">Biyahe Ni Ray</span>
        </div>

        {/* ── 3-STEP BOOKING STEPPER ── */}
        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-4 shadow-sm">
          <div className="flex items-center justify-between max-w-xl mx-auto">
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
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-[#183a2b] text-white'
                          : 'bg-[#f4f0e6] text-[#667068]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.num}
                    </div>
                    <span
                      className={`text-xs font-semibold hidden sm:inline ${
                        isCurrent || isCompleted ? 'text-[#183a2b]' : 'text-[#667068]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`flex-1 h-0.5 mx-3 rounded-full ${
                        step > item.num ? 'bg-emerald-600' : 'bg-[#183a2b]/10'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── MAIN FOCUSED BOOKING MODAL CARD ── */}
        <div className="bg-white rounded-[28px] border border-[#183a2b]/15 shadow-lg overflow-hidden">
          {/* Compact Trip Summary Header */}
          <div className="p-6 sm:p-8 bg-[#faf8f5] border-b border-[#183a2b]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={adventure.imageUrl}
                alt={adventure.title}
                className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[#183a2b]/10"
              />
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#183a2b]">
                  {adventure.title}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#667068] mt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#c56a43]" /> {adventure.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {Math.round(adventure.duration / 60)} hrs
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667068] block">
                Rate per joiner
              </span>
              <span className="font-display text-2xl font-bold text-[#183a2b]">
                ₱{pricePerPax.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Booking Form Body */}
          <div className="p-6 sm:p-8">
            {!currentUser && (
              <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Sign in to reserve your trail slots.</span>
                </div>
                <Link
                  href={`/login?redirect=/book/${adventureId}`}
                  className="font-bold underline text-[#183a2b] shrink-0"
                >
                  Log In →
                </Link>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-5">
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b]"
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs sm:text-sm text-[#183a2b] outline-none focus:border-[#183a2b] appearance-none"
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

              <div className="space-y-2">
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
                      className="w-full px-4 py-2.5 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/20 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
                    />
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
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

              {createdBookingId && step === 2 ? (
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-all shadow-md"
                >
                  <CreditCard className="w-4 h-4 text-[#d7dfc8]" />
                  <span>Open Payment Modal</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-all shadow-md disabled:opacity-50"
                >
                  {submittingBooking ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Confirming Booking...</span>
                    </>
                  ) : (
                    <>
                      <span>Confirm Booking &amp; Proceed to Payment</span>
                    </>
                  )}
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* ── MODAL 2: PAYMENT MODAL ── */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#183a2b]/10">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block">
                  Step 2 of 3 · Payment
                </span>
                <h2 className="font-display text-xl font-bold text-[#183a2b]">
                  Complete Your Payment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4 text-xs">
              {/* Deposit vs Full */}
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

              {/* Channel Selector */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'gcash', label: 'GCash', icon: Smartphone, num: '0917 849 2831', name: 'Ray M. (BNR)' },
                  { id: 'maya', label: 'Maya', icon: Smartphone, num: '0918 732 9401', name: 'Biyahe Ni Ray' },
                  { id: 'bdo', label: 'BDO', icon: Building2, num: '0049 8102 3847', name: 'BNR Travel' },
                  { id: 'bpi', label: 'BPI', icon: Building2, num: '2940 1829 34', name: 'BNR Tours' },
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

              {/* Account Copy Box */}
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

              {/* Reference Number */}
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b] block mb-1">
                  Reference Number *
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

              {/* Receipt Upload */}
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

              <button
                type="submit"
                disabled={submittingPayment}
                className="w-full py-3.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#d7dfc8]" />
                {submittingPayment
                  ? 'Submitting Payment...'
                  : `Submit Payment (₱${payableAmount.toLocaleString()})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3A: SUCCESS MODAL ── */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-7 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43]">
                Step 3 of 3 · Confirmed
              </span>
              <h3 className="font-display text-2xl font-bold text-[#183a2b] mt-1">
                Booking &amp; Payment Submitted!
              </h3>
              <p className="text-xs text-[#667068] mt-2 leading-relaxed">
                Your reservation for <strong>{adventure.title}</strong> and payment reference{' '}
                <span className="font-mono font-bold text-[#183a2b]">{referenceNumber}</span> have been recorded.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              {createdBookingId && (
                <Link
                  href={`/bookings/${createdBookingId}`}
                  className="w-full py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#10271c] transition-colors"
                >
                  View Reservation Voucher
                </Link>
              )}
              <button
                type="button"
                onClick={() => router.push('/my-bookings')}
                className="w-full py-3 rounded-full border border-[#183a2b]/20 bg-white text-[#183a2b] text-xs font-bold uppercase tracking-wider hover:bg-[#f4f0e6] transition-colors"
              >
                Go to My Bookings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3B: ERROR MODAL WITH RETRY ── */}
      {errorModalMessage && (
        <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#faf8f5] rounded-3xl border border-rose-200 p-7 max-w-md w-full shadow-2xl text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#183a2b]">
                Something Went Wrong
              </h3>
              <p className="text-xs text-[#667068] mt-2 leading-relaxed">{errorModalMessage}</p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setErrorModalMessage(null)}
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
