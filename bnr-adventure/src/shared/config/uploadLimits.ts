// Upload size limits, shared by the upload screens (instant feedback) and /api/media/presign (enforced).
// Large drone footage must be compressed before upload, e.g. HandBrake preset "Fast 1080p30".

const MB = 1024 * 1024;

export const MAX_VIDEO_BYTES = 100 * MB;
export const MAX_IMAGE_BYTES = 10 * MB;

export const formatMB = (bytes: number) => `${Math.round(bytes / MB)} MB`;

/** A message explaining why the file is too large, or null when it is within the limit. */
export function uploadSizeError(contentType: string, size: number): string | null {
  if (contentType.startsWith('video/')) {
    if (size > MAX_VIDEO_BYTES) {
      return `This video is ${formatMB(size)}. The limit is ${formatMB(MAX_VIDEO_BYTES)}. Compress it to 1080p with HandBrake (preset "Fast 1080p30") and upload the smaller copy.`;
    }
    return null;
  }
  if (size > MAX_IMAGE_BYTES) {
    return `This image is ${formatMB(size)}. The limit is ${formatMB(MAX_IMAGE_BYTES)}. Resize or export it as JPG first.`;
  }
  return null;
}
