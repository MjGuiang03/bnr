'use client';

import { AnnouncementListSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { memo, useCallback, useRef, useState } from 'react';
import {
  Megaphone,
  Plus,
  AlertTriangle,
  Info,
  Trash2,
  Calendar,
  Users,
} from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import Pagination from '@/frontend/components/ui/Pagination';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { createAnnouncement, deleteAnnouncement } from '@/frontend/data/client';
import { optimistic, useRpc } from '@/frontend/data/hooks';
import type { Announcement } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import { useClientList } from '@/frontend/hooks/useClientList';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';

import { announcementSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';

// One advisory. Memoized: removing one, or a new page, leaves the others alone.
const AnnouncementCard = memo(function AnnouncementCard({
  anno,
  onDelete,
}: {
  anno: Announcement;
  onDelete: (anno: Announcement) => void;
}) {
  return (
    <div
      className={`rounded-2xl border p-6 phone:p-4 transition-colors bg-white ${
        anno.priority === 'high'
          ? 'border-rose-300 bg-rose-50/20'
          : anno.priority === 'medium'
          ? 'border-amber-300 bg-amber-50/20'
          : 'border-emerald-200'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
              anno.priority === 'high'
                ? 'bg-rose-100 text-rose-800'
                : anno.priority === 'medium'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {anno.priority === 'high' ? (
              <AlertTriangle className="w-3 h-3 text-rose-600" />
            ) : (
              <Info className="w-3 h-3" />
            )}
            {anno.priority} Priority
          </span>

          <span className="text-xs text-muted">•</span>

          <span className="text-xs font-medium text-muted flex items-center gap-1">
            <Users className="w-3 h-3 text-forest" />
            Target: <span className="font-medium text-forest">{anno.targetRole}</span>
          </span>
        </div>

        <div className="flex items-center gap-3 phone:justify-between">
          <div className="text-xs text-gray-400 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>
              Posted: {new Date(anno.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>

          <button
            onClick={() => onDelete(anno)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Dismiss & Delete Advisory"
            aria-label={`Delete "${anno.title}"`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="font-display text-lg font-medium text-forest">{anno.title}</h3>
        <p className="mt-2 text-xs phone:text-sm sm:text-sm text-forest/85 leading-relaxed whitespace-pre-line">
          {anno.content}
        </p>
      </div>
    </div>
  );
});

export default function AdminAnnouncementsPage() {
  // Newest first.
  const { data: announcements, error, isValidating, mutate } = useRpc('getAllAnnouncements', []);
  const loadError = error ? friendlyError(error, 'We couldn’t load announcements.') : null;
  const [listError, setListError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();
  const listRef = useRef<HTMLDivElement>(null);
  const list = useClientList(announcements, { pageSize: ROWS_PER_PAGE });

  // --- Publish: the form keeps its own state; the saved advisory goes on top of the list ---
  const [createOpen, setCreateOpen] = useState(false);
  // Counts the openings, so the form starts empty each time.
  const [createOpens, setCreateOpens] = useState(0);
  const openCreate = () => {
    setCreateOpens((n) => n + 1);
    setCreateOpen(true);
  };
  const published = (created: Announcement) => {
    void mutate((current) => current && [created, ...current], { revalidate: false });
    setCreateOpen(false);
  };

  // Delete leaves the list at once and comes back if the server refuses it.
  const handleDeleteAnnouncement = useCallback(
    async (anno: Announcement) => {
      if (!(await confirm({ title: 'Delete this announcement?', confirmLabel: 'Delete', danger: true }))) return;
      setListError(null);
      try {
        await mutate(
          async (current) => {
            await deleteAnnouncement(anno.id);
            return current;
          },
          optimistic((current) => current.filter((a) => a.id !== anno.id))
        );
      } catch (e) {
        console.error(e);
        setListError(ruleOrFriendlyError(e, `We couldn’t delete "${anno.title}". Try again.`));
        // The rollback can also undo another change made meanwhile; ask the server.
        void mutate();
      }
    },
    [confirm, mutate]
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:contents">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Announcements & weather notices
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Post PAGASA and DENR advisories and trip updates. Joiners see them in their notifications.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center fab gap-2 rounded-xl bg-clay px-5 py-2.5 text-xs font-medium text-white hover:bg-clay-deep transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Publish advisory</span>
        </button>
      </div>

      {loadError && <LoadError message={loadError} onRetry={() => void mutate()} retrying={isValidating} />}
      {listError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{listError}</p>
      )}

      {/* ── ANNOUNCEMENTS LIST: 25 a page ── */}
      <div ref={listRef} tabIndex={-1} className="space-y-4 focus:outline-none">
        {!announcements ? (
          !error && <AnnouncementListSkeleton />
        ) : list.total > 0 ? (
          list.rows.map((anno) => <AnnouncementCard key={anno.id} anno={anno} onDelete={handleDeleteAnnouncement} />)
        ) : (
          <div className="rounded-2xl border border-forest/10 bg-white p-12 text-center">
            <Megaphone className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">No active advisories</h3>
            <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
              Broadcast critical trail closures, weather forecasts, or coordinator logistics guidelines to all explorers.
            </p>
            <button
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-forest-light"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create first advisory</span>
            </button>
          </div>
        )}
      </div>
      {announcements && (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          onPageChange={list.setPage}
          listRef={listRef}
          noun="advisories"
        />
      )}

      {/* ── CREATE ANNOUNCEMENT MODAL ── */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Post an announcement"
        description="Joiners see this on their home page."
        dismissible={false}
      >
        {createOpen && (
          <CreateAnnouncementForm key={createOpens} onCancel={() => setCreateOpen(false)} onPublished={published} />
        )}
      </Dialog>
      {confirmDialog}
    </main>
  );
}

// The form keeps its own state, so typing re-renders only the form.
function CreateAnnouncementForm({
  onCancel,
  onPublished,
}: {
  onCancel: () => void;
  onPublished: (created: Announcement) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [targetRole, setTargetRole] = useState<'all' | 'users' | 'coordinators'>('all');
  const [saveError, setSaveError] = useState<string | null>(null);
  const v = useFormValidation(announcementSchema, { title, content, targetRole, priority });

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!v.submit()) return;
    setSubmitting(true);
    try {
      onPublished(await createAnnouncement(title.trim(), content.trim(), targetRole, priority));
    } catch (err) {
      console.error(err);
      setSaveError(ruleOrFriendlyError(err, 'We couldn’t publish this advisory. Try again.'));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleCreateAnnouncement} noValidate className="space-y-4 text-xs font-manrope">
      {saveError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{saveError}</p>
      )}
      <div>
        <label className="block font-medium text-forest mb-1">
          Advisory Title *
        </label>
        <input
          type="text"
          required
          placeholder="e.g. Typhoon Warning: Benguet Trails Suspended"
          value={title}
          maxLength={120}
          {...v.field('title')}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
        />
        <FieldError {...v.errorProps('title')} />
      </div>

      <div className="grid grid-cols-2 phone:grid-cols-1 gap-4">
        <div>
          <label className="block font-medium text-forest mb-1">
            Priority level
          </label>
          <select
            value={priority}
            {...v.field('priority')}
            onChange={(e) => setPriority(e.target.value as any)}
            className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
          >
            <option value="low">Low (General Notice)</option>
            <option value="medium">Medium (Weather / Preparation)</option>
            <option value="high">High (Urgent / Trail Closure)</option>
          </select>
          <FieldError {...v.errorProps('priority')} />
        </div>

        <div>
          <label className="block font-medium text-forest mb-1">
            Target recipients
          </label>
          <select
            value={targetRole}
            {...v.field('targetRole')}
            onChange={(e) => setTargetRole(e.target.value as any)}
            className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
          >
            <option value="all">All explorers & team</option>
            <option value="users">Explorers only</option>
            <option value="coordinators">Coordinators only</option>
          </select>
          <FieldError {...v.errorProps('targetRole')} />
        </div>
      </div>

      <div>
        <label className="block font-medium text-forest mb-1">
          Advisory Details & Guidance *
        </label>
        <textarea
          rows={4}
          required
          placeholder="Detail the affected routes, dates, rescheduling policy, and emergency safety guidelines…"
          value={content}
          maxLength={2000}
          {...v.field('content')}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-xl border border-forest/20 bg-white p-3 text-sm text-forest outline-none"
        />
        <FieldError {...v.errorProps('content')} />
      </div>

      <div className="sheet-actions flex justify-end gap-3 pt-6 border-t border-forest/10">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-forest/20 text-forest font-medium hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-clay text-white font-medium hover:bg-clay-deep disabled:opacity-50"
        >
          {submitting ? 'Publishing…' : 'Publish advisory'}
        </button>
      </div>
    </form>
  );
}
