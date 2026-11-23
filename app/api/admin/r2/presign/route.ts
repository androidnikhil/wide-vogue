import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createR2PresignedUpload, getR2ConfigStatus } from '@/lib/r2';

export const runtime = 'nodejs';

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
]);

const ALLOWED_IMAGE_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/avif',
]);

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const status = getR2ConfigStatus();
  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const configStatus = getR2ConfigStatus();
    if (!configStatus.configured) {
      return NextResponse.json(
        {
          error: `Cloudflare R2 is not configured yet. Missing: ${configStatus.missing.join(', ')}`,
          missing: configStatus.missing,
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const fileName = String(body?.fileName || 'media.mp4');
    const contentType = String(body?.contentType || 'video/mp4').toLowerCase();
    const fileSize = Number(body?.fileSize || 0);
    const mediaType = body?.mediaType === 'image' ? 'image' : 'video';

    if (mediaType === 'video') {
      if (!ALLOWED_VIDEO_TYPES.has(contentType)) {
        return NextResponse.json(
          { error: `Unsupported video format (${contentType}). Please upload MP4, WebM, or MOV.` },
          { status: 400 }
        );
      }
      if (fileSize > MAX_VIDEO_BYTES) {
        return NextResponse.json(
          { error: 'Video exceeds the 100MB limit.' },
          { status: 400 }
        );
      }
    } else {
      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        return NextResponse.json(
          { error: `Unsupported image format (${contentType}).` },
          { status: 400 }
        );
      }
      if (fileSize > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: 'Image exceeds the 10MB limit.' },
          { status: 400 }
        );
      }
    }

    const folder = mediaType === 'video' ? 'gallery/videos' : 'gallery/images';
    const presigned = await createR2PresignedUpload({
      fileName,
      contentType,
      folder,
    });

    return NextResponse.json(presigned);
  } catch (error) {
    console.error('[R2 Presign Error]', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to prepare Cloudflare R2 upload' },
      { status: 500 }
    );
  }
}

