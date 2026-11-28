'use client';

import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  Download,
  RefreshCw,
  Clock,
  CreditCard,
  CalendarDays,
  Mountain,
  Users,
  Settings,
  Calendar,
} from 'lucide-react';
import { getAllAuditLogs } from '@/lib/db';
import { AuditLog } from '@/types';

const categoryConfig: Record<
  AuditLog['category'],
  { label: string; color: string; icon: any }
> = {
  payment: { label: 'Payment', color: 'bg-emerald-50 text-emerald-800 border-emerald-200', icon: CreditCard },
  schedule: { label: 'Schedule', color: 'bg-blue-50 text-blue-800 border-blue-200', icon: CalendarDays },
  booking: { label: 'Booking', color: 'bg-amber-50 text-amber-800 border-amber-200', icon: Calendar },
  adventure: { label: 'Adventure', color: 'bg-purple-50 text-purple-800 border-purple-200', icon: Mountain },
  user: { label: 'User', color: 'bg-rose-50 text-rose-800 border-rose-200', icon: Users },
  settings: { label: 'Settings', color: 'bg-gray-100 text-gray-800 border-gray-300', icon: Settings },
};

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await getAllAuditLogs();
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = logs.filter((log) => {
    const matchCategory = categoryFilter === 'all' || log.category === categoryFilter;
    const matchSearch =
      !searchTerm ||
      log.actorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.targetId.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCategory && matchSearch;
  });

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Category', 'Action', 'Target ID', 'Details'];
    const rows = filtered.map((l) => [
      l.timestamp,
      `"${l.actorName}"`,
      l.actorRole,
      l.category,
      `"${l.action}"`,
      l.targetId,
      `"${l.details.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bnr-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Governance &amp; Accountability
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Activity &amp; Security Audit Logs
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Chronological record of staff actions across payment verifications, batch schedules, and platform settings.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={loadLogs}
            className="p-2.5 rounded-full border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] transition-all shadow-sm"
            title="Refresh Logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-[#d7dfc8]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-[#183a2b]/10 shadow-sm w-fit">
          {['all', 'payment', 'schedule', 'booking', 'adventure', 'user', 'settings'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                categoryFilter === cat
                  ? 'bg-[#183a2b] text-white shadow-sm'
                  : 'text-[#667068] hover:text-[#183a2b]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667068]" />
          <input
            type="text"
            placeholder="Search actor, action, target..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-[#183a2b]/15 bg-white text-xs text-[#183a2b] placeholder-[#667068] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-3xl border border-[#183a2b]/10 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-xs font-semibold text-[#667068]">
            Loading audit trail...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <ShieldAlert className="w-10 h-10 text-[#183a2b]/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-[#183a2b]">No Matching Audit Events</h3>
            <p className="text-xs text-[#667068] mt-1">
              Try adjusting your search or category filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f0e6]/70 border-b border-[#183a2b]/10 text-[10px] font-bold uppercase tracking-wider text-[#667068]">
                  <th className="py-4 px-5">Timestamp</th>
                  <th className="py-4 px-5">Staff Actor</th>
                  <th className="py-4 px-5">Category</th>
                  <th className="py-4 px-5">Action</th>
                  <th className="py-4 px-5">Target</th>
                  <th className="py-4 px-5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#183a2b]/5">
                {filtered.map((log) => {
                  const cfg = categoryConfig[log.category] || categoryConfig.settings;
                  const Icon = cfg.icon;
                  return (
                    <tr key={log.id} className="hover:bg-[#f4f0e6]/30 transition-colors">
                      <td className="py-4 px-5 text-[#667068] whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#183a2b]/50" />
                          {new Date(log.timestamp).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-bold text-[#183a2b] block">{log.actorName}</span>
                        <span className="text-[10px] uppercase font-bold text-[#c56a43]">{log.actorRole}</span>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cfg.color}`}
                        >
                          <Icon className="w-3 h-3" />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#183a2b]">{log.action}</td>
                      <td className="py-4 px-5 font-mono text-[#667068]">{log.targetId}</td>
                      <td className="py-4 px-5 text-[#183a2b]/80 max-w-md">{log.details}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
