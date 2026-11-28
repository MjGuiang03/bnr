'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Trash2, Mountain, AlertCircle } from 'lucide-react';
import { getAdventureById, updateAdventure, deleteAdventure } from '@/lib/db';
import { Adventure } from '@/types';

export default function AdventureEditPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    imageUrl: '',
    category: 'Hiking',
    price: '',
    duration: '',
    maxParticipants: '',
    difficulty: 'Moderate' as 'Easy' | 'Moderate' | 'Hard',
    location: '',
    includes: '',
    requirements: '',
    featured: false,
    active: true,
  });

  useEffect(() => {
    if (params?.id) {
      getAdventureById(params.id)
        .then((adv) => {
          if (adv) {
            setAdventure(adv);
            setFormData({
              title: adv.title || '',
              description: adv.description || '',
              imageUrl: adv.imageUrl || '',
              category: adv.category || 'Hiking',
              price: adv.price?.toString() || '2500',
              duration: adv.duration ? (Math.round(adv.duration / 60)).toString() : '8',
              maxParticipants: adv.maxParticipants?.toString() || '15',
              difficulty: adv.difficulty || 'Moderate',
              location: adv.location || '',
              includes: adv.includes ? adv.includes.join(', ') : '',
              requirements: adv.requirements ? adv.requirements.join(', ') : '',
              featured: !!adv.featured,
              active: adv.active !== undefined ? adv.active : true,
            });
          }
        })
        .finally(() => setLoading(false));
    }
  }, [params?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateAdventure(params.id, {
        title: formData.title,
        description: formData.description,
        imageUrl: formData.imageUrl,
        category: formData.category,
        price: Number(formData.price) || 2500,
        duration: (Number(formData.duration) || 8) * 60,
        maxParticipants: Number(formData.maxParticipants) || 15,
        difficulty: formData.difficulty,
        location: formData.location,
        includes: formData.includes.split(',').map((s) => s.trim()).filter(Boolean),
        requirements: formData.requirements.split(',').map((s) => s.trim()).filter(Boolean),
        featured: formData.featured,
        active: formData.active,
      });
      router.push('/admin/adventures');
    } catch (err: any) {
      setError(err.message || 'Failed to update adventure');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to permanently delete this expedition?')) return;
    try {
      await deleteAdventure(params.id);
      router.push('/admin/adventures');
    } catch (err: any) {
      setError(err.message || 'Failed to delete');
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Mountain className="w-8 h-8 text-[#183a2b] mx-auto mb-3 animate-pulse" />
        <p className="text-xs text-[#667068]">Loading expedition details...</p>
      </div>
    );
  }

  if (!adventure) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <h2 className="font-display text-2xl font-bold text-[#183a2b]">Expedition Not Found</h2>
        <p className="text-xs text-[#667068] mt-2 mb-6">The adventure you are trying to edit does not exist.</p>
        <Link
          href="/admin/adventures"
          className="inline-flex rounded-xl bg-[#183a2b] px-4 py-2 text-xs font-bold text-white"
        >
          Back to Adventures
        </Link>
      </div>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 font-manrope">
      {/* Top action header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/adventures"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#183a2b] hover:text-[#c56a43] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Adventures</span>
        </Link>

        <button
          onClick={handleDelete}
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Expedition</span>
        </button>
      </div>

      <div className="rounded-[28px] border border-[#183a2b]/15 bg-white p-6 sm:p-10 shadow-sm">
        <div className="mb-6 pb-4 border-b border-gray-100">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">Edit Route Profile</p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            {adventure.title}
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Update pricing, trail duration, gear guidelines, or availability.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Expedition Title
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none focus:border-[#183a2b]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
              >
                <option value="Hiking">Hiking</option>
                <option value="Community">Community</option>
                <option value="Caving">Caving</option>
                <option value="Camping">Camping</option>
                <option value="Waterfalls">Waterfalls</option>
              </select>
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Difficulty Grade
              </label>
              <select
                value={formData.difficulty}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
              >
                <option value="Easy">Easy (Beginner)</option>
                <option value="Moderate">Moderate (Intermediate)</option>
                <option value="Hard">Hard (Major Trek)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Rate (₱ PHP)
              </label>
              <input
                type="number"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
              />
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Duration (Hours)
              </label>
              <input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
              />
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Max Pax (Slot Limit)
              </label>
              <input
                type="number"
                value={formData.maxParticipants}
                onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Location
            </label>
            <input
              type="text"
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Cover Image URL
            </label>
            <input
              type="url"
              value={formData.imageUrl}
              onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Description / Overview
            </label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Inclusions (comma-separated)
            </label>
            <input
              type="text"
              value={formData.includes}
              onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Requirements (comma-separated)
            </label>
            <input
              type="text"
              value={formData.requirements}
              onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
              className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
            />
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="rounded text-[#183a2b] focus:ring-[#183a2b]"
              />
              <span className="font-bold text-[#183a2b]">Active & Available for Booking</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="rounded text-[#183a2b] focus:ring-[#183a2b]"
              />
              <span className="font-bold text-[#183a2b]">Feature on Landing Page</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
            <Link
              href="/admin/adventures"
              className="px-5 py-2.5 rounded-xl border border-[#183a2b]/20 text-[#183a2b] font-bold hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#183a2b] text-white font-bold hover:bg-[#285740] shadow-md disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#d7dfc8]" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
