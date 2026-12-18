'use client';

import { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  AlertTriangle,
  Info,
  X,
  Trash2,
  Calendar,
  Users,
} from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { getAllAnnouncements, createAnnouncement, deleteAnnouncement } from '@/frontend/data/client';
import { Announcement } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';

import { announcementSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [targetRole, setTargetRole] = useState<'all' | 'users' | 'coordinators'>('all');
  const [saveError, setSaveError] = useState<string | null>(null);
  const v = useFormValidation(announcementSchema, { title, content, targetRole, priority });

  const loadAnnouncements = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getAllAnnouncements();
      setAnnouncements(data);
    } catch (e) {
      setLoadError(friendlyError(e, 'We couldn’t load announcements.'));
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!v.submit()) return;
    setSubmitting(true);
    try {
      await createAnnouncement(title.trim(), content.trim(), targetRole, priority);
      setIsCreateModalOpen(false);
      setTitle('');
      setContent('');
      setPriority('medium');
      setTargetRole('all');
      v.reset();
      await loadAnnouncements();
    } catch (err) {
      console.error(err);
      setSaveError(ruleOrFriendlyError(err, 'We couldn’t publish this advisory. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (await confirm({ title: 'Delete this announcement?', confirmLabel: 'Delete', danger: true })) {
      await deleteAnnouncement(id);
      await loadAnnouncements();
    }
  };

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
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center fab gap-2 rounded-xl bg-clay px-5 py-2.5 text-xs font-medium text-white hover:bg-clay-deep transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Publish advisory</span>
        </button>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadAnnouncements} retrying={loading} />}

      {/* ── ANNOUNCEMENTS LIST ── */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-10 text-center text-xs text-muted bg-white rounded-2xl border border-gray-100">
            Loading announcements...
          </div>
        ) : announcements.length > 0 ? (
          announcements.map((anno) => (
            <div
              key={anno.id}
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
                    onClick={() => handleDeleteAnnouncement(anno.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Dismiss & Delete Advisory"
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
          ))
        ) : (
          <div className="rounded-2xl border border-forest/10 bg-white p-12 text-center">
            <Megaphone className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">No active advisories</h3>
            <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
              Broadcast critical trail closures, weather forecasts, or coordinator logistics guidelines to all explorers.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-forest-light"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create first advisory</span>
            </button>
          </div>
        )}
      </div>

      {/* ── CREATE ANNOUNCEMENT MODAL ── */}
      <Dialog
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Post an announcement"
        description="Joiners see this on their home page."
        dismissible={false}
      >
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
                  onClick={() => setIsCreateModalOpen(false)}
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
      </Dialog>
      {confirmDialog}
    </main>
  );
}
