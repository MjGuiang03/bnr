'use client';

import { useState } from 'react';
import { ImagePlus, Video, X, Star, Loader2, Link as LinkIcon } from 'lucide-react';
import { z } from 'zod';
import { uploadSizeError, formatMB, MAX_VIDEO_BYTES } from '@/shared/config/uploadLimits';
import { link, orEmpty } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';

const linkFieldsSchema = z.object({
  photoLink: orEmpty(link('the photo link')),
  videoLink: orEmpty(link('the video link')),
});

export const MAX_PHOTOS = 10;

/** Upload one file to Cloudflare R2 through the presign API. Returns its public URL. */
export async function uploadToR2(file: File, folder: string): Promise<string> {
  const tooBig = uploadSizeError(file.type, file.size);
  if (tooBig) throw new Error(tooBig);
  const presignRes = await fetch('/api/media/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, contentType: file.type, folder, size: file.size }),
  });
  const presign = await presignRes.json();
  if (!presignRes.ok) throw new Error(presign.error || 'Upload is not available right now.');
  const put = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  if (!put.ok) throw new Error('Upload failed. Try again.');
  return presign.publicUrl as string;
}

/**
 * Photos (first one is the cover) + one optional highlight video.
 * Each can be uploaded or pasted as a link.
 */
export default function AdventureMediaFields({
  photos,
  onPhotosChange,
  videoUrl,
  onVideoChange,
}: {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  videoUrl: string;
  onVideoChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState<'photos' | 'video' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoLink, setPhotoLink] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const v = useFormValidation(linkFieldsSchema, { photoLink: photoLink.trim(), videoLink: videoLink.trim() });

  const addPhotoFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - photos.length;
    const list = Array.from(files).slice(0, room);
    setBusy('photos');
    setError(null);
    try {
      const urls: string[] = [];
      for (const f of list) urls.push(await uploadToR2(f, 'adventure-images'));
      onPhotosChange([...photos, ...urls]);
      if (files.length > room) setError(`Only ${MAX_PHOTOS} photos allowed. Extra files were skipped.`);
    } catch (e: any) {
      setError(`${e.message} You can paste an image link instead.`);
    } finally {
      setBusy(null);
    }
  };

  const addPhotoLink = () => {
    const url = photoLink.trim();
    if (!url || photos.length >= MAX_PHOTOS) return;
    if (v.errors.photoLink) return v.touch('photoLink');
    onPhotosChange([...photos, url]);
    setPhotoLink('');
    v.reset();
  };

  const applyVideoLink = () => {
    v.touch('videoLink');
    const url = videoLink.trim();
    if (!url || v.errors.videoLink) return;
    onVideoChange(url);
    setVideoLink('');
  };

  const addVideoFile = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setBusy('video');
    setError(null);
    try {
      onVideoChange(await uploadToR2(f, 'adventure-videos'));
    } catch (e: any) {
      setError(`${e.message} You can paste a video link instead.`);
    } finally {
      setBusy(null);
    }
  };

  const remove = (i: number) => onPhotosChange(photos.filter((_, j) => j !== i));
  const makeCover = (i: number) => onPhotosChange([photos[i], ...photos.filter((_, j) => j !== i)]);

  const input =
    'flex-1 min-w-0 rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forest outline-none focus:border-forest';

  return (
    <div className="space-y-5">
      {/* Photos */}
      <div>
        <div className="flex items-baseline justify-between mb-1">
          <p className="font-semibold text-forest">Photos</p>
          <span className="text-xs text-muted tabular-nums">
            {photos.length}/{MAX_PHOTOS}
          </span>
        </div>
        <p className="text-xs text-muted mb-2">The first photo is the cover.</p>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {photos.map((url, i) => (
            <div key={url + i} className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-forest/10">
              <img src={url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              {i === 0 ? (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-forest px-2 py-0.5 text-2xs font-semibold text-white">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makeCover(i)}
                  className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-2xs font-semibold text-forest opacity-0 group-hover:opacity-100 focus:opacity-100 phone:opacity-100 transition-opacity"
                >
                  <Star className="w-3 h-3" /> Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-forest hover:text-rose-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {photos.length < MAX_PHOTOS && (
            <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-forest/20 hover:border-forest/40 grid place-items-center cursor-pointer text-muted hover:text-forest transition-colors">
              <span className="flex flex-col items-center gap-1 text-xs font-semibold">
                {busy === 'photos' ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
                {busy === 'photos' ? 'Uploading…' : 'Add photos'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy !== null}
                onChange={(e) => {
                  addPhotoFiles(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          )}
        </div>

        {photos.length < MAX_PHOTOS && (
          <div className="mt-2 flex gap-2">
            <input
              type="url"
              aria-label="Photo link"
              placeholder="Or paste an image link"
              maxLength={2000}
              value={photoLink}
              onChange={(e) => setPhotoLink(e.target.value)}
              {...v.field('photoLink')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addPhotoLink();
                }
              }}
              className={input}
            />
            <button
              type="button"
              onClick={addPhotoLink}
              disabled={!photoLink.trim()}
              className="inline-flex items-center gap-1 rounded-xl border border-forest/20 px-3 text-xs font-semibold text-forest hover:bg-forest/5 disabled:opacity-40"
            >
              <LinkIcon className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        )}
        <FieldError {...v.errorProps('photoLink')} />
      </div>

      {/* Video */}
      <div>
        <p className="font-semibold text-forest mb-1">Highlight video</p>
        <p className="text-xs text-muted mb-2">Optional. One video, like drone footage. It plays first on the trip card.</p>

        {videoUrl ? (
          <div className="relative rounded-xl overflow-hidden bg-ink">
            <video src={videoUrl} controls muted playsInline preload="metadata" className="w-full aspect-video object-cover" />
            <button
              type="button"
              onClick={() => onVideoChange('')}
              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-forest hover:text-rose-700"
            >
              <X className="w-3.5 h-3.5" /> Remove video
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-forest/20 hover:border-forest/40 py-5 cursor-pointer text-xs font-semibold text-muted hover:text-forest transition-colors">
              {busy === 'video' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
              {busy === 'video' ? 'Uploading video…' : `Upload .mp4, .webm or .mov (max ${formatMB(MAX_VIDEO_BYTES)})`}
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                disabled={busy !== null}
                onChange={(e) => {
                  addVideoFile(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            <input
              type="url"
              aria-label="Video link"
              placeholder="Or paste a direct .mp4 link"
              maxLength={2000}
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
              {...v.field('videoLink')}
              onBlur={applyVideoLink}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyVideoLink();
                }
              }}
              className={`${input} w-full`}
            />
            <FieldError {...v.errorProps('videoLink')} />
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
          {error}
        </p>
      )}
    </div>
  );
}
