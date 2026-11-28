'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Mountain,
  Plus,
  Search,
  MapPin,
  Clock,
  Users,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  X,
} from 'lucide-react';
import { getAllAdventures, createAdventure, deleteAdventure, updateAdventure } from '@/lib/db';
import { Adventure } from '@/types';

export default function AdminAdventuresPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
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
    includes: 'Accredited Guide, DENR Permits, Environmental Fees',
    requirements: 'Trek shoes, 2L water, Trail snacks',
    featured: false,
    active: true,
  });

  const loadAdventures = async () => {
    setLoading(true);
    try {
      const data = await getAllAdventures(false);
      setAdventures(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdventures();
  }, []);

  const handleToggleActive = async (adv: Adventure) => {
    try {
      await updateAdventure(adv.id, { active: !adv.active });
      await loadAdventures();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await deleteAdventure(id);
      await loadAdventures();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const userStr = localStorage.getItem('bnr-current-user');
      const userId = userStr ? JSON.parse(userStr).id : 'admin-1';

      await createAdventure(
        {
          title: formData.title,
          description: formData.description,
          imageUrl: formData.imageUrl || 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800',
          category: formData.category,
          price: Number(formData.price) || 2500,
          duration: Number(formData.duration) * 60 || 480,
          maxParticipants: Number(formData.maxParticipants) || 15,
          difficulty: formData.difficulty,
          location: formData.location || 'Philippines',
          includes: formData.includes.split(',').map((s) => s.trim()).filter(Boolean),
          requirements: formData.requirements.split(',').map((s) => s.trim()).filter(Boolean),
          featured: formData.featured,
          active: formData.active,
          coordinatorId: userId,
        },
        userId
      );

      setIsCreateModalOpen(false);
      setFormData({
        title: '',
        description: '',
        imageUrl: '',
        category: 'Hiking',
        price: '',
        duration: '',
        maxParticipants: '',
        difficulty: 'Moderate',
        location: '',
        includes: 'Accredited Guide, DENR Permits, Environmental Fees',
        requirements: 'Trek shoes, 2L water, Trail snacks',
        featured: false,
        active: true,
      });
      await loadAdventures();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['All', ...Array.from(new Set(adventures.map((a) => a.category).filter(Boolean)))];

  const filtered = adventures.filter((adv) => {
    const matchCat = categoryFilter === 'All' || adv.category === categoryFilter;
    const matchSearch =
      !searchTerm ||
      adv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      adv.location.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">Expeditions & Tours</p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Manage Adventures
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Create, update route itineraries, manage slot capacity, and toggle publication status.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#285740] transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#d7dfc8]" />
          <span>Add New Adventure</span>
        </button>
      </div>

      {/* ── SEARCH & FILTER CONTROLS ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#183a2b]/10 shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search adventure title or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/15 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider transition-all ${
                categoryFilter === cat
                  ? 'bg-[#183a2b] text-white'
                  : 'bg-white text-[#667068] border border-[#183a2b]/15 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── ADVENTURES TABLE / LIST ── */}
      <div className="rounded-[28px] border border-[#183a2b]/10 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-[#667068]">Loading expedition records...</div>
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] border-b border-[#183a2b]/10 text-[10px] uppercase font-bold tracking-wider text-[#667068]">
                <tr>
                  <th className="py-4 px-6">Route & Destination</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Difficulty</th>
                  <th className="py-4 px-4">Rate (PHP)</th>
                  <th className="py-4 px-4">Max Slots</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((adv) => (
                  <tr key={adv.id} className="hover:bg-[#f4f0e6]/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={adv.imageUrl}
                          alt={adv.title}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-gray-200"
                        />
                        <div>
                          <div className="font-bold text-sm text-[#183a2b]">{adv.title}</div>
                          <div className="flex items-center gap-1 text-[11px] text-[#667068] mt-0.5">
                            <MapPin className="w-3 h-3 text-[#c56a43]" />
                            <span>{adv.location}</span>
                            <span>•</span>
                            <Clock className="w-3 h-3" />
                            <span>{Math.round(adv.duration / 60)} hrs</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-semibold text-[#183a2b]">
                      {adv.category}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          adv.difficulty === 'Easy'
                            ? 'bg-emerald-100 text-emerald-800'
                            : adv.difficulty === 'Hard'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {adv.difficulty}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-display font-bold text-sm text-[#183a2b]">
                      ₱{adv.price.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-[#667068] font-bold">
                      {adv.maxParticipants} Pax
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleToggleActive(adv)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                          adv.active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                        title="Click to toggle active state"
                      >
                        {adv.active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {adv.active ? 'Active' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <Link
                        href={`/admin/adventures/${adv.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#183a2b]/20 hover:bg-[#183a2b] hover:text-white text-[#183a2b] font-bold transition-all text-xs"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(adv.id, adv.title)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors text-xs font-bold"
                        title="Delete adventure"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-[#667068]">
            No adventures found matching your criteria.
          </div>
        )}
      </div>

      {/* ── CREATE ADVENTURE MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#faf8f5] rounded-[28px] border border-[#183a2b]/15 p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#183a2b]/10 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#183a2b]">Add New Expedition Route</h2>
                <p className="text-xs text-[#667068] mt-0.5">Publish a mountain trek, cave exploration, or community trip</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs font-manrope">
              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Adventure Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mt. Pulag Akiki-Ambangeg Circuit"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none focus:border-[#183a2b]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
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
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Difficulty Grade
                  </label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  >
                    <option value="Easy">Easy (Beginner)</option>
                    <option value="Moderate">Moderate (Intermediate)</option>
                    <option value="Hard">Hard (Major Climb)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Rate (₱ PHP) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="2500"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Duration (Hours)
                  </label>
                  <input
                    type="number"
                    placeholder="8"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Max Pax
                  </label>
                  <input
                    type="number"
                    placeholder="15"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Location (Province / Peak) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Benguet & Nueva Vizcaya, Philippines"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Cover Photo Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Description / Itinerary Summary
                </label>
                <textarea
                  rows={3}
                  placeholder="Write an inviting, thoughtful overview of this trail experience..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Inclusions (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.includes}
                  onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-2.5 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Requirements (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-2.5 text-sm text-[#183a2b] outline-none"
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
                  className="px-6 py-2.5 rounded-xl bg-[#183a2b] text-white font-bold hover:bg-[#285740] shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Save & Publish Adventure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
