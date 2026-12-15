'use client';

import { useState, useEffect } from 'react';
import {
  Video,
  Plus,
  Trash2,
  UploadCloud,
  CheckCircle2,
  EyeOff,
  Mountain,
  Globe,
  X,
  RefreshCw,
  AlertCircle,
  Link2,
} from 'lucide-react';
import {
  getAllVideos,
  createVideo,
  updateVideo,
  deleteVideo,
  getAllAdventures,
} from '@/lib/db';
import { VideoItem, Adventure } from '@/types';

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loading, setLoading] = useState(true);
  const [placementFilter, setPlacementFilter] = useState<'all' | 'landing' | 'adventure'>('all');

  // Add Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [placement, setPlacement] = useState<'landing' | 'adventure'>('landing');
  const [adventureId, setAdventureId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [r2Key, setR2Key] = useState('');
  const [active, setActive] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [vidList, advList] = await Promise.all([
        getAllVideos(),
        getAllAdventures(false),
      ]);
      setVideos(vidList);
      setAdventures(advList);
      if (advList.length > 0 && !adventureId) {
        setAdventureId(advList[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadNotice(null);

    try {
      // Request presigned R2 URL
      const presignRes = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || 'video/mp4',
          folder: placement === 'landing' ? 'landing-videos' : 'adventure-videos',
        }),
      });

      const presignData = await presignRes.json();

      if (!presignRes.ok) {
        // R2 not configured yet -> notify admin gracefully
        setUploadNotice(
          presignData.error ||
            'Cloudflare R2 is not configured yet. You can paste a direct .mp4/.webm URL below.'
        );
        return;
      }

      // Upload directly to Cloudflare R2
      const putRes = await fetch(presignData.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'video/mp4' },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error('Direct upload to Cloudflare R2 failed.');
      }

      setVideoUrl(presignData.publicUrl);
      setR2Key(presignData.key);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
      }
      setUploadNotice('Uploaded to Cloudflare R2 successfully!');
    } catch (err: any) {
      setUploadNotice(err?.message || 'Upload failed. You can still paste a direct video URL.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !videoUrl.trim()) return;

    setSubmitting(true);
    try {
      const selectedAdv = adventures.find((a) => a.id === adventureId);
      await createVideo({
        title: title.trim(),
        videoUrl: videoUrl.trim(),
        r2Key: r2Key || undefined,
        placement,
        adventureId: placement === 'adventure' ? adventureId : undefined,
        adventureTitle: placement === 'adventure' ? selectedAdv?.title : undefined,
        active,
      });

      setIsModalOpen(false);
      setTitle('');
      setVideoUrl('');
      setR2Key('');
      setUploadNotice(null);
      setActive(true);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (video: VideoItem) => {
    await updateVideo(video.id, { active: !video.active });
    await loadData();
  };

  const handleDelete = async (video: VideoItem) => {
    if (!confirm(`Remove video "${video.title}"?`)) return;
    if (video.r2Key) {
      try {
        await fetch(`/api/media?key=${encodeURIComponent(video.r2Key)}`, {
          method: 'DELETE',
        });
      } catch {
        // Ignore if R2 is not configured locally
      }
    }
    await deleteVideo(video.id);
    await loadData();
  };

  const filtered = videos.filter((v) => {
    if (placementFilter === 'all') return true;
    return v.placement === placementFilter;
  });

  const landingCount = videos.filter((v) => v.placement === 'landing').length;
  const adventureCount = videos.filter((v) => v.placement === 'adventure').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Cloudflare R2 &amp; Media
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Videos &amp; Trail Reels
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Add, preview, or remove videos displayed on the Landing Page and individual Adventure pages.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] transition-all shadow-sm"
            title="Refresh videos"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#285740] transition-all"
          >
            <Plus className="w-4 h-4 text-[#d7dfc8]" />
            <span>Add Video</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-[#183a2b]/10 shadow-sm w-fit">
        {[
          { id: 'all', label: `All Videos (${videos.length})` },
          { id: 'landing', label: `Landing Page (${landingCount})` },
          { id: 'adventure', label: `Adventure Trails (${adventureCount})` },
        ].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setPlacementFilter(id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              placementFilter === id
                ? 'bg-[#183a2b] text-white shadow-sm'
                : 'text-[#667068] hover:text-[#183a2b]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Videos Grid */}
      {loading ? (
        <div className="py-20 text-center text-xs text-[#667068]">Loading media library...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-16 text-center shadow-sm max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-full bg-[#183a2b]/8 flex items-center justify-center mx-auto mb-4">
            <Video className="w-7 h-7 text-[#183a2b]/40" />
          </div>
          <h3 className="font-display text-xl font-bold text-[#183a2b] mb-2">
            No Videos Added Yet
          </h3>
          <p className="text-xs text-[#667068] leading-relaxed mb-6">
            Upload a video to Cloudflare R2 or paste a direct MP4/WebM link to showcase trail footage on your Landing Page or Adventure pages.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#10271c] transition-colors"
          >
            <Plus className="w-4 h-4 text-[#d7dfc8]" />
            Add First Video
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((video) => (
            <div
              key={video.id}
              className="bg-white rounded-3xl border border-[#183a2b]/10 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative bg-black aspect-video">
                  <video
                    src={video.videoUrl}
                    controls
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        video.placement === 'landing'
                          ? 'bg-[#d7dfc8] text-[#183a2b]'
                          : 'bg-[#f4f0e6] text-[#c56a43]'
                      }`}
                    >
                      {video.placement === 'landing' ? (
                        <>
                          <Globe className="w-3 h-3" /> Landing Page
                        </>
                      ) : (
                        <>
                          <Mountain className="w-3 h-3" /> Adventure
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(video)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        video.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-gray-100 text-gray-600 border-gray-300'
                      }`}
                    >
                      {video.active ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" /> Hidden
                        </>
                      )}
                    </button>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#183a2b] leading-snug">
                    {video.title}
                  </h3>

                  {video.adventureTitle && (
                    <p className="text-[11px] text-[#667068] truncate">
                      Linked Trail: <strong className="text-[#183a2b]">{video.adventureTitle}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#faf8f5] border-t border-[#183a2b]/10 flex items-center justify-between text-xs">
                <span className="text-[10px] text-[#667068] font-mono truncate max-w-[180px]">
                  {video.r2Key ? 'R2 Storage' : 'External URL'}
                </span>

                <button
                  type="button"
                  onClick={() => handleDelete(video)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 font-bold text-xs transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── ADD VIDEO MODAL ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block">
                  Cloudflare R2 &amp; Media
                </span>
                <h3 className="text-xl font-display font-bold text-[#183a2b]">
                  Add New Video
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVideo} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Video Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mt. Pinatubo Sunrise Drone Reel"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white font-semibold text-[#183a2b]"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Display Placement *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPlacement('landing')}
                    className={`p-3 rounded-2xl border text-left font-bold transition-all ${
                      placement === 'landing'
                        ? 'border-[#183a2b] bg-[#183a2b] text-white'
                        : 'border-[#183a2b]/15 bg-white text-[#183a2b]'
                    }`}
                  >
                    <Globe className="w-4 h-4 mb-1" />
                    Landing Page
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlacement('adventure')}
                    className={`p-3 rounded-2xl border text-left font-bold transition-all ${
                      placement === 'adventure'
                        ? 'border-[#183a2b] bg-[#183a2b] text-white'
                        : 'border-[#183a2b]/15 bg-white text-[#183a2b]'
                    }`}
                  >
                    <Mountain className="w-4 h-4 mb-1" />
                    Specific Adventure
                  </button>
                </div>
              </div>

              {placement === 'adventure' && (
                <div>
                  <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Select Adventure *
                  </label>
                  <select
                    required
                    value={adventureId}
                    onChange={(e) => setAdventureId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white font-semibold text-[#183a2b]"
                  >
                    {adventures.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* R2 Upload Dropzone */}
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Upload Video File to Cloudflare R2
                </label>
                <label className="block border-2 border-dashed border-[#183a2b]/20 hover:border-[#183a2b]/40 rounded-2xl p-5 text-center bg-white cursor-pointer transition-colors">
                  <UploadCloud className="w-7 h-7 text-[#183a2b]/50 mx-auto mb-1.5" />
                  <p className="font-semibold text-[#183a2b]">
                    {uploading ? 'Uploading to R2...' : 'Click to choose .mp4, .webm, or .mov'}
                  </p>
                  <p className="text-[10px] text-[#667068] mt-0.5">
                    Uploads directly to Cloudflare R2 bucket when configured in .env
                  </p>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                {uploadNotice && (
                  <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <span>{uploadNotice}</span>
                  </div>
                )}
              </div>

              {/* Direct Video URL */}
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Video URL (Auto-filled on R2 upload, or paste MP4 link) *
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667068]" />
                  <input
                    type="url"
                    required
                    placeholder="https://pub-xxxx.r2.dev/landing-videos/trail.mp4"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white text-[#183a2b]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded text-[#183a2b]"
                />
                <span className="font-bold text-[#183a2b]">Publish immediately</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#183a2b]/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#183a2b]/20 font-bold text-[#183a2b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="px-5 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
