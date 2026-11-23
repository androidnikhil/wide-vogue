import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const REQUIRED_ENV_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'R2_PUBLIC_URL',
] as const;

export function getR2ConfigStatus() {
  const missing = REQUIRED_ENV_KEYS.filter((k) => !process.env[k]?.trim());
  return {
    configured: missing.length === 0,
    missing,
  };
}

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 credentials are not configured in environment variables.');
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

export async function createR2PresignedUpload({
  fileName,
  contentType,
  folder = 'gallery',
}: {
  fileName: string;
  contentType: string;
  folder?: string;
}) {
  const status = getR2ConfigStatus();
  if (!status.configured) {
    throw new Error(`Missing Cloudflare R2 environment variables: ${status.missing.join(', ')}`);
  }

  const bucket = process.env.R2_BUCKET_NAME!.trim();
  const publicBase = process.env.R2_PUBLIC_URL!.trim().replace(/\/+$/, '');

  const rawExt = fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '');
  const uniqueKey = `${safeFolder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${rawExt}`;

  const client = getR2Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: uniqueKey,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });
  const publicUrl = `${publicBase}/${uniqueKey}`;

  return {
    uploadUrl,
    publicUrl,
    key: uniqueKey,
  };
}

