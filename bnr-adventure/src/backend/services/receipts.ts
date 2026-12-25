// Payment receipt storage rules (ADR-026).
// Receipts are private. They live in the private R2 bucket, or inline as a data URL
// when that bucket is not configured. They never go to the public media bucket.

/** Every receipt object key starts with this prefix. The user id marks the uploader. */
export const receiptKeyPrefix = (userId: string) => `receipts/${userId}/`;

/** Same-origin path that checks access, then redirects to a short-lived signed link. */
export const privateReceiptViewUrl = (key: string) => `/api/media/private?key=${encodeURIComponent(key)}`;

/**
 * The receiptUrl that pages get for every receipt. Receipt queries never load the stored image
 * (an inline one can be several MB); src/app/api/media/receipt/route.ts checks access and serves it.
 */
export const receiptViewUrl = (receiptId: string) => `/api/media/receipt?id=${encodeURIComponent(receiptId)}`;

/** A key is well formed when it is under receipts/<id>/ and has no path tricks. */
export function isReceiptKey(key: unknown): key is string {
  return typeof key === 'string' && /^receipts\/[A-Za-z0-9_-]+\/[a-z0-9.\-_]+$/.test(key) && !key.includes('..');
}

// Vercel caps a request body at 4.5 MB, so a bigger inline image cannot arrive anyway.
const MAX_DATA_URL_CHARS = 5_000_000;

/**
 * Checks the receipt fields from a payment submission.
 * Returns the values to store, or an error message for a 400 response.
 * The server builds receiptUrl itself for R2 uploads, so a client cannot point it at another site.
 */
export function resolveReceiptUpload(
  input: { receiptUrl?: unknown; r2Key?: unknown },
  uploaderId: string
): { receiptUrl: string; r2Key?: string } | { error: string } {
  if (input.r2Key !== undefined && input.r2Key !== null && input.r2Key !== '') {
    if (!isReceiptKey(input.r2Key) || !input.r2Key.startsWith(receiptKeyPrefix(uploaderId))) {
      return { error: 'That receipt upload is not valid. Upload the receipt again.' };
    }
    return { receiptUrl: privateReceiptViewUrl(input.r2Key), r2Key: input.r2Key };
  }
  const url = input.receiptUrl;
  if (typeof url !== 'string' || !url) {
    return { error: 'Upload a photo or screenshot of your receipt.' };
  }
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(url) || url.length > MAX_DATA_URL_CHARS) {
    return { error: 'That receipt image is not valid. Upload the receipt again.' };
  }
  return { receiptUrl: url };
}
