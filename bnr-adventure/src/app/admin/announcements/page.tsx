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
import { getAllAnnouncements, createAnnouncement, deleteAnnouncement } from '@/lib/db';
import { Announcement } from '@/types';

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [targetRole, setTargetRole] = useState<'all' | 'users' | 'coordinators'>('all');

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const data = await getAllAnnouncements();
      setAnnouncements(data);
    } catch (e) {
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
    setSubmitting(true);
    try {
      await createAnnouncement(title, content, targetRole, priority);
      setIsCreateModalOpen(false);
      setTitle('');
      setContent('');
      setPriority('medium');
      setTargetRole('all');
      await loadAnnouncements();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (confirm('Are you sure you want to dismiss and delete this advisory?')) {
      await deleteAnnouncement(id);
      await loadAnnouncements();
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">Trail Advisories & News</p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Announcements & Weather Notices
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Broadcast emergency weather alerts, PAGASA/DENR advisories, and preparation updates to hikers and guides.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#c56a43] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#a94f31] transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Publish Advisory</span>
        </button>
      </div>

      {/* ── ANNOUNCEMENTS LIST ── */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-20 text-center text-xs text-[#667068] bg-white rounded-2xl border border-gray-100">
            Loading announcements...
          </div>
        ) : announcements.length > 0 ? (
          announcements.map((anno) => (
            <div
              key={anno.id}
              className={`rounded-2xl border p-6 transition-all bg-white shadow-sm ${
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
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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

                  <span className="text-xs text-[#667068]">•</span>

                  <span className="text-xs font-medium text-[#667068] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#183a2b]" />
                    Target: <span className="font-bold text-[#183a2b] uppercase">{anno.targetRole}</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-[11px] text-gray-400 flex items-center gap-1">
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
                <h3 className="font-display text-lg font-bold text-[#183a2b]">{anno.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#183a2b]/85 leading-relaxed whitespace-pre-line">
                  {anno.content}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[28px] border border-[#183a2b]/10 bg-white p-12 text-center shadow-sm">
            <Megaphone className="w-10 h-10 text-[#183a2b]/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-[#183a2b]">No Active Advisories</h3>
            <p className="text-xs text-[#667068] mt-1 max-w-sm mx-auto">
              Broadcast critical trail closures, weather forecasts, or coordinator logistics guidelines to all explorers.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#285740]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Advisory</span>
            </button>
          </div>
        )}
      </div>

      {/* ── CREATE ANNOUNCEMENT MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#faf8f5] rounded-[28px] border border-[#183a2b]/15 p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#183a2b]/10 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#183a2b]">Post Trail Advisory</h2>
                <p className="text-xs text-[#667068] mt-0.5">Broadcast an alert or reminder</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="space-y-4 text-xs font-manrope">
              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Advisory Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Typhoon Warning: Benguet Trails Suspended"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Priority Level
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  >
                    <option value="low">Low (General Notice)</option>
                    <option value="medium">Medium (Weather / Preparation)</option>
                    <option value="high">High (Urgent / Trail Closure)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Target Recipients
                  </label>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as any)}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  >
                    <option value="all">All Explorers & Team</option>
                    <option value="users">Explorers Only</option>
                    <option value="coordinators">Coordinators Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Advisory Details & Guidance *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detail the affected routes, dates, rescheduling policy, and emergency safety guidelines..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-[#183a2b]/10">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#183a2b]/20 text-[#183a2b] font-bold hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#c56a43] text-white font-bold hover:bg-[#a94f31] shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish Advisory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
