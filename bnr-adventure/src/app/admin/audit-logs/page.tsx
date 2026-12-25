'use client';

import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { memo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  ShieldAlert,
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
import { exportAuditLogsCsv } from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import type { AuditFilter, AuditLog } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import Pagination from '@/frontend/components/ui/Pagination';
import SearchInput from '@/frontend/components/ui/SearchInput';
import { useDebouncedValue } from '@/frontend/hooks/useDebouncedValue';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';

const categoryConfig: Record<
  AuditLog['category'],
  { label: string; color: string; icon: any }
> = {
  payment: { label: 'Payment', color: 'bg-emerald-50 text-emerald-800 border-emerald-200', icon: CreditCard },
  schedule: { label: 'Schedule', color: 'bg-blue-50 text-blue-800 border-blue-200', icon: CalendarDays },
  booking: { label: 'Booking', color: 'bg-amber-50 text-amber-800 border-amber-200', icon: Calendar },
  adventure: { label: 'Adventure', color: 'bg-forest/5 text-forest border-forest/15', icon: Mountain },
  user: { label: 'User', color: 'bg-rose-50 text-rose-800 border-rose-200', icon: Users },
  settings: { label: 'Settings', color: 'bg-gray-100 text-gray-800 border-gray-300', icon: Settings },
};

const CATEGORIES: AuditFilter[] = ['all', 'payment', 'schedule', 'booking', 'adventure', 'user', 'settings'];

const LogRow = memo(function LogRow({ log }: { log: AuditLog }) {
  const cfg = categoryConfig[log.category] || categoryConfig.settings;
  const Icon = cfg.icon;
  return (
    <tr className="hover:bg-sand/30 transition-colors phone:!flex phone:flex-col">
      <td data-label="When" className="py-2.5 px-5 text-muted whitespace-nowrap">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-forest/50" />
          {new Date(log.timestamp).toLocaleDateString('en-PH', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </td>
      <td data-label="By" className="py-2.5 px-5">
        <span className="font-medium text-forest block phone:ml-auto">{log.actorName}</span>
        <span className="text-xs font-medium text-clay">{log.actorRole}</span>
      </td>
      <td data-label="Category" className="py-2.5 px-5">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}
        >
          <Icon className="w-3 h-3" />
          {cfg.label}
        </span>
      </td>
      <td className="py-2.5 px-5 phone:order-first phone:text-base font-medium text-forest">{log.action}</td>
      <td data-label="Target" className="py-2.5 px-5 font-mono text-muted">{log.targetId}</td>
      <td className="py-2.5 px-5 phone:-order-1 text-forest/80 max-w-md">{log.details}</td>
    </tr>
  );
});

export default function AdminAuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AuditFilter>('all');
  const [exporting, setExporting] = useState(false);
  const q = useDebouncedValue(searchTerm.trim(), 300);

  // A new filter or search starts again at page 1.
  const filterKey = `${categoryFilter}|${q}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const tableRef = useRef<HTMLDivElement>(null);

  // One page from the server; every entry can be reached (the old list stopped at the newest 500).
  const { data, error, isLoading, isValidating, mutate } = useRpc('listAuditLogs', [{ category: categoryFilter, q, page }], { keepPreviousData: true });
  const loadError = error ? friendlyError(error, 'We couldn’t load the activity log.') : null;
  const stale = isLoading && !!data;
  const logs = data?.rows ?? [];

  // The file is made on the server, from every entry that matches the filter and search.
  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const csv = await exportAuditLogsCsv({ category: categoryFilter, q });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bnr-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      toast.error(friendlyError(e, 'We couldn’t export the audit log. Try again.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Audit log
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Every staff action on payments, departures, accounts and settings, newest first
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto phone:self-stretch">
          <button
            onClick={() => void mutate()}
            className="p-2.5 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh Logs"
            aria-label="Refresh logs"
          >
            <RefreshCw className={`w-4 h-4 ${isValidating ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleExportCsv}
            disabled={exporting}
            aria-busy={exporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 phone:flex-1 phone:justify-center phone:text-sm rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-medium transition-colors disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {loadError && <LoadError message={loadError} onRetry={() => void mutate()} retrying={isValidating} />}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 phone:flex-col phone:items-stretch phone:gap-3">
        <div className="chip-row phone:[&>*]:capitalize flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-forest/10 w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              aria-pressed={categoryFilter === cat}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-muted hover:text-forest'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          label="Search the audit log"
          placeholder="Search actor, action, target…"
          className="max-w-xs phone:max-w-none w-full"
          inputClassName="w-full pl-10 pr-10 py-2 rounded-2xl border border-forest/15 bg-white text-xs text-forest placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest"
        />
      </div>

      {/* Logs Table */}
      <div
        ref={tableRef}
        tabIndex={-1}
        aria-busy={stale}
        className={`bg-white rounded-2xl border border-forest/10 overflow-hidden transition-opacity focus:outline-none ${stale ? 'opacity-60' : ''}`}
      >
        {!data ? (
          <TableSkeleton label="Loading audit logs" columns={['w-28', 'w-24', 'w-20', 'w-28', 'w-24', 'w-40']} />
        ) : logs.length === 0 ? (
          <div className="p-16 text-center">
            <ShieldAlert className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">No matching audit events</h3>
            <p className="text-sm text-muted mt-0.5">
              Try adjusting your search or category filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="stack-table w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-sand/70 border-b border-forest/10 text-xs font-medium text-muted">
                  <th className="py-2.5 px-5">Timestamp</th>
                  <th className="py-2.5 px-5">Staff actor</th>
                  <th className="py-2.5 px-5">Category</th>
                  <th className="py-2.5 px-5">Action</th>
                  <th className="py-2.5 px-5">Target</th>
                  <th className="py-2.5 px-5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/5">
                {logs.map((log) => (
                  <LogRow key={log.id} log={log} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {data && (
        <Pagination
          page={page}
          pageSize={ROWS_PER_PAGE}
          total={data.total}
          onPageChange={(p) => setPaging({ key: filterKey, page: p })}
          listRef={tableRef}
          noun="entries"
        />
      )}
    </main>
  );
}
