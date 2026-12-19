'use client';

import { VideoGridSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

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
  RefreshCw,
  AlertCircle,
  Link2,
} from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import {
  getAllVideos,
  createVideo,
  updateVideo,
  deleteVideo,
  getAllAdventures,
} from '@/frontend/data/client';
import { VideoItem, Adventure } from '@/shared/types';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import { uploadSizeError, formatMB, MAX_VIDEO_BYTES } from '@/shared/config/uploadLimits';
import { videoSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();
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
  const [saveError, setSaveError] = useState<string | null>(null);
  const v = useFormValidation(videoSchema, {
    title: title.trim(),
    videoUrl: videoUrl.trim(),
    r2Key: r2Key || undefined,
    placement,
    adventureId: placement === 'adventure' ? adventureId : undefined,
    active,
  });

  const openAddModal = () => {
    v.reset();
    setSaveError(null);
    setIsModalOpen(true);
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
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
    } catch (e) {
      console.error(e);
      setLoadError(friendlyError(e, 'We couldn’t load videos.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const tooBig = uploadSizeError(file.type || 'video/mp4', file.size);
    if (tooBig) {
      setUploadNotice(tooBig);
      return;
    }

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
          size: file.size,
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
      setUploadNotice('Uploaded to Cloudflare R2');
    } catch (err: any) {
      setUploadNotice(friendlyError(err, 'Upload failed. You can still paste a direct video URL.'));
    } finally {
      setUploading(false);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!v.submit()) return;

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
    } catch (err) {
      setSaveError(ruleOrFriendlyError(err, 'Could not save the video. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (video: VideoItem) => {
    await updateVideo(video.id, { active: !video.active });
    await loadData();
  };

  const handleDelete = async (video: VideoItem) => {
    if (!(await confirm({ title: `Remove "${video.title}"?`, confirmLabel: 'Remove', danger: true }))) return;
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

  const filtered = videos.filter((item) => {
    if (placementFilter === 'all') return true;
    return item.placement === placementFilter;
  });

  const landingCount = videos.filter((item) => item.placement === 'landing').length;
  const adventureCount = videos.filter((item) => item.placement === 'adventure').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Videos
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Videos shown on the landing page and on each adventure page
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh videos"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={openAddModal}
            className="inline-flex items-center fab gap-2 rounded-xl bg-forest px-5 py-2.5 text-xs font-medium text-white hover:bg-forest-light transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add video</span>
          </button>
        </div>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadData} retrying={loading} />}

      {/* Filter Pills */}
      <div className="chip-row flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-forest/10 w-fit">
        {[
          { id: 'all', label: `All Videos (${videos.length})` },
          { id: 'landing', label: `Landing Page (${landingCount})` },
          { id: 'adventure', label: `Adventure Trails (${adventureCount})` },
        ].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setPlacementFilter(id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
              placementFilter === id
                ? 'bg-forest text-white shadow-sm'
                : 'text-muted hover:text-forest'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Videos Grid */}
      {loading ? (
        <VideoGridSkeleton />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-forest/10 p-16 phone:px-6 phone:py-10 text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-full bg-forest/8 flex items-center justify-center mx-auto mb-4">
            <Video className="w-7 h-7 text-forest/40" />
          </div>
          <h3 className="font-display text-xl font-medium text-forest mb-2">
            No videos added yet
          </h3>
          <p className="text-xs text-muted leading-relaxed mb-6">
            Upload a video to Cloudflare R2 or paste a direct MP4/WebM link to showcase trail footage on your Landing Page or Adventure pages.
          </p>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest text-white text-xs font-medium hover:bg-forest-deep transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add first video
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 phone:grid-cols-1 phone:gap-4">
          {filtered.map((video) => (
            <div
              key={video.id}
              className="bg-white rounded-2xl border border-forest/10 overflow-hidden transition-colors flex flex-col justify-between"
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                        video.placement === 'landing'
                          ? 'bg-moss text-forest'
                          : 'bg-sand text-clay'
                      }`}
                    >
                      {video.placement === 'landing' ? (
                        <>
                          <Globe className="w-3 h-3" /> Landing page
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${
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

                  <h3 className="font-display text-base font-medium text-forest leading-snug">
                    {video.title}
                  </h3>

                  {video.adventureTitle && (
                    <p className="text-xs text-muted truncate">
                      Linked Trail: <strong className="text-forest">{video.adventureTitle}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-sand-light border-t border-forest/10 flex items-center justify-between text-xs">
                <span className="text-xs text-muted font-mono truncate max-w-[180px]">
                  {video.r2Key ? 'R2 Storage' : 'External URL'}
                </span>

                <button
                  type="button"
                  onClick={() => handleDelete(video)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 font-medium text-xs transition-colors"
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
      <Dialog
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add video"
        dismissible={false}
      >
            <form onSubmit={handleCreateVideo} noValidate className="space-y-4 text-xs">
              {saveError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                  <span>{saveError}</span>
                </div>
              )}
              <div>
                <label className="font-medium text-forest/75 block mb-1.5">
                  Video Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Mt. Pinatubo Sunrise Drone Reel"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  {...v.field('title')}
                  className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white font-medium text-forest"
                />
                <FieldError {...v.errorProps('title')} />
              </div>

              <div>
                <label className="font-medium text-forest/75 block mb-1.5">
                  Display Placement *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPlacement('landing')}
                    className={`p-3 rounded-2xl border text-left font-medium transition-colors ${
                      placement === 'landing'
                        ? 'border-forest bg-forest text-white'
                        : 'border-forest/15 bg-white text-forest'
                    }`}
                  >
                    <Globe className="w-4 h-4 mb-1" />
                    Landing page
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlacement('adventure')}
                    className={`p-3 rounded-2xl border text-left font-medium transition-colors ${
                      placement === 'adventure'
                        ? 'border-forest bg-forest text-white'
                        : 'border-forest/15 bg-white text-forest'
                    }`}
                  >
                    <Mountain className="w-4 h-4 mb-1" />
                    Specific adventure
                  </button>
                </div>
              </div>

              {placement === 'adventure' && (
                <div>
                  <label className="font-medium text-forest/75 block mb-1.5">
                    Select Adventure *
                  </label>
                  <select
                    required
                    value={adventureId}
                    onChange={(e) => setAdventureId(e.target.value)}
                    {...v.field('adventureId')}
                    className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white font-medium text-forest"
                  >
                    <option value="">Choose a trip</option>
                    {adventures.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                  <FieldError {...v.errorProps('adventureId')} />
                </div>
              )}

              {/* R2 Upload Dropzone */}
              <div>
                <label className="font-medium text-forest/75 block mb-1.5">
                  Upload a video file
                </label>
                <label className="block border-2 border-dashed border-forest/20 hover:border-forest/40 rounded-2xl p-5 text-center bg-white cursor-pointer transition-colors">
                  <UploadCloud className="w-7 h-7 text-forest/50 mx-auto mb-1.5" />
                  <p className="font-medium text-forest">
                    {uploading ? 'Uploading to R2…' : 'Click to choose .mp4, .webm, or .mov'}
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    Max {formatMB(MAX_VIDEO_BYTES)}. Compress drone footage to 1080p with HandBrake first.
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
                  <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <span>{uploadNotice}</span>
                  </div>
                )}
              </div>

              {/* Direct Video URL */}
              <div>
                <label className="font-medium text-forest/75 block mb-1.5">
                  Video URL (Auto-filled on R2 upload, or paste MP4 link) *
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="url"
                    required
                    placeholder="https://pub-xxxx.r2.dev/landing-videos/trail.mp4"
                    maxLength={2000}
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    {...v.field('videoUrl')}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-forest"
                  />
                </div>
                <FieldError {...v.errorProps('videoUrl')} />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded text-forest"
                />
                <span className="font-medium text-forest">Publish immediately</span>
              </label>

              <div className="sheet-actions flex justify-end gap-2 pt-3 border-t border-forest/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-forest/20 font-medium text-forest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="px-5 py-2 rounded-full bg-forest hover:bg-forest-deep text-white font-medium disabled:opacity-50"
                >
                  {submitting ? 'Saving…' : 'Save video'}
                </button>
              </div>
            </form>
      </Dialog>
      {confirmDialog}
    </main>
  );
}
