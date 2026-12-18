import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const accountId = process.env.R2_ACCOUNT_ID || '';
const accessKeyId = process.env.R2_ACCESS_KEY_ID || '';
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || '';
const bucketName = process.env.R2_BUCKET_NAME || 'bnr-adventure-media';
const publicUrlBase = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
// Payment receipts go to a separate bucket with no public access.
// They are read only through short-lived signed links (see createR2PresignedReadUrl).
const privateBucketName = process.env.R2_PRIVATE_BUCKET_NAME || '';

export function isR2Configured(): boolean {
  return Boolean(accountId && accessKeyId && secretAccessKey && bucketName);
}

/** True when the private bucket for payment receipts is set. */
export function isR2PrivateConfigured(): boolean {
  return Boolean(accountId && accessKeyId && secretAccessKey && privateBucketName);
}

function getR2Client(): S3Client {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in .env.'
    );
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function bucketFor(isPrivate: boolean | undefined): string {
  if (!isPrivate) {
    if (!isR2Configured()) throw new Error('Cloudflare R2 public bucket is not configured.');
    return bucketName;
  }
  if (!isR2PrivateConfigured()) throw new Error('Cloudflare R2 private bucket is not configured. Set R2_PRIVATE_BUCKET_NAME in .env.');
  return privateBucketName;
}

export function buildR2PublicUrl(key: string): string {
  if (!publicUrlBase) return `/${key}`;
  return `${publicUrlBase}/${key}`;
}

export async function createR2PresignedUploadUrl(params: {
  key: string;
  contentType: string;
  /** Exact file size in bytes. Signed into the URL, so R2 rejects an upload of any other size. */
  contentLength: number;
  expiresInSeconds?: number;
  /** Upload to the private receipts bucket. The result then has no public URL. */
  private?: boolean;
}): Promise<{ uploadUrl: string; publicUrl: string | null; key: string }> {
  const bucket = bucketFor(params.private);
  const client = getR2Client();

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });

  return {
    uploadUrl,
    publicUrl: params.private ? null : buildR2PublicUrl(params.key),
    key: params.key,
  };
}

/** Short-lived signed GET link for an object in the private receipts bucket. */
export async function createR2PresignedReadUrl(key: string, expiresInSeconds = 60): Promise<string> {
  const bucket = bucketFor(true);
  const client = getR2Client();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: expiresInSeconds });
}

export async function deleteR2Object(key: string): Promise<void> {
  if (!key || !isR2Configured()) return;
  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}
