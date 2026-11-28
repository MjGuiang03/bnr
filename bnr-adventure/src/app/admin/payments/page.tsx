'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  ExternalLink,
  Eye,
  AlertCircle,
  FileCheck2,
  DollarSign,
  Smartphone,
  Building2,
  ShieldCheck,
  X
} from 'lucide-react';
import { getAllPaymentReceipts, updatePaymentReceiptStatus } from '@/lib/db';
import { PaymentReceipt, PaymentReceiptStatus } from '@/types';

export default function AdminPaymentsPage() {
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'verified' | 'rejected'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Lightbox modal state
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);

  // Reject modal state
  const [rejectingReceiptId, setRejectingReceiptId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadReceipts = async () => {
    setLoading(true);
    try {
      const data = await getAllPaymentReceipts();
      setReceipts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, []);

  const handleVerify = async (receiptId: string) => {
    setActionLoading(receiptId);
    try {
      await updatePaymentReceiptStatus(receiptId, 'verified');
      await loadReceipts();
    } catch (e) {
      console.error(e);
      alert('Failed to verify payment receipt.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingReceiptId) return;
    setActionLoading(rejectingReceiptId);
    try {
      await updatePaymentReceiptStatus(
        rejectingReceiptId,
        'rejected',
        rejectionReason || 'Reference number or deposit slip could not be matched with bank records.'
      );
      setRejectingReceiptId(null);
      setRejectionReason('');
      await loadReceipts();
    } catch (e) {
      console.error(e);
      alert('Failed to reject receipt.');
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = receipts.filter((r) => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchSearch =
      !searchTerm ||
      r.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.adventureTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.bookingId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.userId.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const countPending = receipts.filter((r) => r.status === 'submitted').length;
  const countVerified = receipts.filter((r) => r.status === 'verified').length;
  const countRejected = receipts.filter((r) => r.status === 'rejected').length;
  const totalVerifiedVolume = receipts
    .filter((r) => r.status === 'verified')
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Finance &amp; Verification
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Payment Receipts &amp; Ledger
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Review uploaded GCash, Maya, and bank deposit slips, match reference numbers, and confirm hiker slots.
          </p>
        </div>

        <button
          onClick={loadReceipts}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] text-xs font-bold uppercase tracking-wider transition-all self-start sm:self-auto shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Ledger
        </button>
      </div>

      {/* ── KPI METRIC CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-amber-700">
            {countPending}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Awaiting coordinator review</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Verified Receipts</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {countVerified}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Slots automatically confirmed</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Verified Revenue</span>
            <DollarSign className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            ₱{totalVerifiedVolume.toLocaleString()}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Confirmed deposits received</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Rejected Slips</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-rose-700">
            {countRejected}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Invalid or mismatched ref numbers</p>
        </div>
      </div>

      {/* ── CONTROLS: SEARCH & STATUS FILTER ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-[#183a2b]/10 shadow-sm w-fit">
          {[
            { id: 'all', label: `All (${receipts.length})` },
            { id: 'submitted', label: `Pending (${countPending})` },
            { id: 'verified', label: `Verified (${countVerified})` },
            { id: 'rejected', label: `Rejected (${countRejected})` },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                statusFilter === id
                  ? 'bg-[#183a2b] text-white shadow-sm'
                  : 'text-[#667068] hover:text-[#183a2b]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667068]" />
          <input
            type="text"
            placeholder="Search reference #, adventure, booking..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-[#183a2b]/15 bg-white text-xs text-[#183a2b] placeholder-[#667068] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
          />
        </div>
      </div>

      {/* ── RECEIPTS TABLE ── */}
      <div className="bg-white rounded-3xl border border-[#183a2b]/10 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-xs font-semibold text-[#667068]">
            Loading payment receipts ledger...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <CreditCard className="w-10 h-10 text-[#183a2b]/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-[#183a2b] mb-1">
              No Payment Receipts Found
            </h3>
            <p className="text-xs text-[#667068]">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search query or status filter.'
                : 'No deposit slips have been uploaded by joiners yet.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f4f0e6]/60 border-b border-[#183a2b]/10 text-[10px] font-bold uppercase tracking-wider text-[#667068]">
                  <th className="py-4 px-6">Receipt / Slip</th>
                  <th className="py-4 px-6">Booking Reference</th>
                  <th className="py-4 px-6">Expedition Route</th>
                  <th className="py-4 px-6">Amount &amp; Method</th>
                  <th className="py-4 px-6">Reference Number</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Verification Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#183a2b]/5 text-xs">
                {filtered.map((receipt) => {
                  const isPending = receipt.status === 'submitted';
                  const isVerified = receipt.status === 'verified';
                  const isRejected = receipt.status === 'rejected';

                  return (
                    <tr key={receipt.id} className="hover:bg-[#f4f0e6]/30 transition-colors">
                      {/* Slip Thumbnail */}
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptUrl(receipt.receiptUrl)}
                          className="relative group block w-14 h-14 rounded-xl overflow-hidden border border-[#183a2b]/15 shadow-sm"
                          title="Click to view slip full resolution"
                        >
                          <img
                            src={receipt.receiptUrl}
                            alt="Slip Preview"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                            <Eye className="w-4 h-4" />
                          </div>
                        </button>
                      </td>

                      {/* Booking ID */}
                      <td className="py-4 px-6">
                        <Link
                          href={`/bookings/${receipt.bookingId}`}
                          className="font-mono font-bold text-[#183a2b] hover:underline flex items-center gap-1"
                          title="View official voucher"
                        >
                          {receipt.bookingId}
                          <ExternalLink className="w-3 h-3 text-[#667068]" />
                        </Link>
                        <span className="text-[10px] text-[#667068] block mt-0.5">
                          {new Date(receipt.submittedAt).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>

                      {/* Adventure */}
                      <td className="py-4 px-6 font-semibold text-[#183a2b] max-w-xs truncate">
                        {receipt.adventureTitle}
                        {receipt.notes && (
                          <span className="text-[10px] text-[#667068] italic block truncate">
                            &quot;{receipt.notes}&quot;
                          </span>
                        )}
                      </td>

                      {/* Amount & Method */}
                      <td className="py-4 px-6">
                        <span className="font-display font-bold text-sm text-[#183a2b] block">
                          ₱{receipt.amount.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#667068] mt-0.5">
                          {receipt.paymentMethod === 'gcash' || receipt.paymentMethod === 'maya' ? (
                            <Smartphone className="w-3 h-3 text-[#183a2b]" />
                          ) : (
                            <Building2 className="w-3 h-3 text-[#183a2b]" />
                          )}
                          {receipt.paymentMethod}
                        </span>
                      </td>

                      {/* Ref # */}
                      <td className="py-4 px-6">
                        <span className="font-mono font-bold text-xs bg-[#f4f0e6] px-2.5 py-1 rounded-lg border border-[#183a2b]/10 text-[#183a2b]">
                          {receipt.referenceNumber}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {isPending && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-300">
                            <Clock className="w-3 h-3" /> Under Review
                          </span>
                        )}
                        {isVerified && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        {isPending ? (
                          <div className="inline-flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              disabled={actionLoading === receipt.id}
                              onClick={() => handleVerify(receipt.id)}
                              className="px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] uppercase tracking-wider transition-all disabled:opacity-50 flex items-center gap-1 shadow-sm"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading === receipt.id}
                              onClick={() => setRejectingReceiptId(receipt.id)}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] uppercase tracking-wider transition-all disabled:opacity-50 flex items-center gap-1"
                            >
                              <XCircle className="w-3 h-3" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#667068] italic">
                            {isVerified ? 'Slot Confirmed' : receipt.rejectionReason || 'Rejected'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── RECEIPT LIGHTBOX MODAL ── */}
      {selectedReceiptUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedReceiptUrl(null)}
        >
          <div
            className="relative bg-white rounded-3xl p-4 max-w-2xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 px-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#183a2b]">
                Deposit Slip Inspection
              </span>
              <button
                onClick={() => setSelectedReceiptUrl(null)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#183a2b]/15 bg-black flex items-center justify-center max-h-[70vh]">
              <img
                src={selectedReceiptUrl}
                alt="Full Resolution Deposit Slip"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── REJECTION REASON MODAL ── */}
      {rejectingReceiptId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRejectingReceiptId(null)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 max-w-md w-full shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-lg font-display font-bold text-[#183a2b]">
                Reject Payment Receipt
              </h3>
              <p className="text-xs text-[#667068] mt-1">
                Please provide a reason so the explorer knows how to correct their submission.
              </p>
            </div>

            <textarea
              rows={3}
              placeholder="e.g. Reference number does not appear in GCash account, or screenshot is illegible."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full p-3 rounded-2xl border border-[#183a2b]/20 bg-white text-xs text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingReceiptId(null)}
                className="px-4 py-2 rounded-full border border-[#183a2b]/20 text-xs font-bold text-[#183a2b] hover:bg-[#183a2b]/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
