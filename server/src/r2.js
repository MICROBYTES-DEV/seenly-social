import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID?.replace(/\\n/g, '')?.trim() || '';
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID?.replace(/\\n/g, '')?.trim() || '';
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY?.replace(/\\n/g, '')?.trim() || '';
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME?.replace(/\\n/g, '')?.trim() || '';
let R2_PUBLIC_URL = process.env.R2_PUBLIC_URL?.replace(/\\n/g, '')?.trim() || '';

if (R2_PUBLIC_URL && R2_PUBLIC_URL.endsWith('/')) {
  R2_PUBLIC_URL = R2_PUBLIC_URL.slice(0, -1);
}

export const hasR2Config = !!(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME);

export const s3Client = hasR2Config ? new S3Client({
  region: 'auto',
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
}) : null;

export const generatePresignedUrl = async (key, contentType) => {
  if (!s3Client) throw new Error('R2 not configured');
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });
  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  const publicUrl = R2_PUBLIC_URL ? `${R2_PUBLIC_URL}/${key}` : `https://${R2_BUCKET_NAME}.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;
  return { uploadUrl, publicUrl };
};

export const listAllR2Files = async () => {
  if (!s3Client) throw new Error('R2 not configured');
  const command = new ListObjectsV2Command({
    Bucket: R2_BUCKET_NAME,
  });
  const data = await s3Client.send(command);
  if (!data.Contents) return [];
  
  return data.Contents.map(item => {
    const key = item.Key;
    const publicUrl = R2_PUBLIC_URL ? `${R2_PUBLIC_URL}/${key}` : `https://${R2_BUCKET_NAME}.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;
    return { key, publicUrl, size: item.Size, lastModified: item.LastModified };
  });
};

export const KNOWN_R2_BUCKETS = [
  R2_BUCKET_NAME,
  'modebook',
  'videostories',
  'pyq-parking-storage',
].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);

export const deleteR2ObjectByKey = async (key, bucketOverride = '') => {
  if (!s3Client || !key) return false;
  const cleanKey = String(key).replace(/^\/+/, '');
  if (!cleanKey) return false;

  const candidates = bucketOverride
    ? [bucketOverride, ...KNOWN_R2_BUCKETS.filter(b => b !== bucketOverride)]
    : KNOWN_R2_BUCKETS;

  for (const bucket of candidates) {
    try {
      await s3Client.send(new HeadObjectCommand({ Bucket: bucket, Key: cleanKey }));
      await s3Client.send(new DeleteObjectCommand({ Bucket: bucket, Key: cleanKey }));
      return true;
    } catch (err) {
      if (err?.name === 'NotFound' || err?.$metadata?.httpStatusCode === 404) {
        continue;
      }
      throw err;
    }
  }

  // Fallback idempotent delete on primary bucket if head failed non-fatally
  await s3Client.send(new DeleteObjectCommand({ Bucket: bucketOverride || R2_BUCKET_NAME, Key: cleanKey }));
  return true;
};

export const uploadR2Object = async (key, buffer, contentType) => {
  if (!s3Client) throw new Error('R2 not configured');
  await s3Client.send(new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }));
  return R2_PUBLIC_URL ? `${R2_PUBLIC_URL}/${key}` : `https://${R2_BUCKET_NAME}.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;
};
