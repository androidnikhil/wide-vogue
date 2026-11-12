'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createGalleryItem } from '@/lib/actions/gallery.actions';
import { toast } from 'sonner';
import { UploadButton } from '@/lib/uploadthing';
import { convertFilesToWebP } from '@/lib/utils/image-converter';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Video,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  CheckCircle2,
  Film,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';

async function uploadFileToR2({
  file,
  mediaType,
  onProgress,
}: {
  file: File;
  mediaType: 'video' | 'image';
  onProgress?: (pct: number) => void;
}): Promise<string> {
  const presignRes = await fetch('/api/admin/r2/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type || (mediaType === 'video' ? 'video/mp4' : 'image/webp'),
      fileSize: file.size,
      mediaType,
    }),
  });

  const presignData = await presignRes.json();
  if (!presignRes.ok) {
    throw new Error(presignData?.error || 'Could not start Cloudflare R2 upload');
  }

  const { uploadUrl, publicUrl } = presignData as { uploadUrl: string; publicUrl: string };

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || (mediaType === 'video' ? 'video/mp4' : 'image/webp'));

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(
          new Error(
            `R2 upload failed (HTTP ${xhr.status}). Check your R2 bucket CORS policy and public access.`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          'Network / CORS error uploading to Cloudflare R2. Please verify CORS allows PUT from this origin.'
        )
      );
    };

    xhr.send(file);
  });

  return publicUrl;
}

export default function GalleryForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('video');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [position, setPosition] = useState(0);
  const [isPublished, setIsPublished] = useState(true);

  const [r2Status, setR2Status] = useState<{ checked: boolean; configured: boolean; missing: string[] }>({
    checked: false,
    configured: false,
    missing: [],
  });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  useEffect(() => {
    fetch('/api/admin/r2/presign')
      .then((r) => r.json())
      .then((data) => {
        setR2Status({
          checked: true,
          configured: Boolean(data?.configured),
          missing: Array.isArray(data?.missing) ? data.missing : [],
        });
      })
      .catch(() => {
        setR2Status({ checked: true, configured: false, missing: [] });
      });
  }, []);

  const handleR2MediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (mediaType === 'video' && file.size > 100 * 1024 * 1024) {
      toast.error('Video exceeds 100MB limit.');
      return;
    }

    setUploadingMedia(true);
    setUploadProgress(0);
    try {
      let fileToUpload = file;
      if (mediaType === 'image') {
        toast.loading('Converting photo to lightweight WebP...', { id: 'r2-webp' });
        const converted = await convertFilesToWebP([file]);
        toast.dismiss('r2-webp');
        if (converted[0]) fileToUpload = converted[0];
      }

      const publicUrl = await uploadFileToR2({
        file: fileToUpload,
        mediaType,
        onProgress: setUploadProgress,
      });

      setMediaUrl(publicUrl);
      toast.success(`${mediaType === 'video' ? 'Video reel' : 'Photo'} uploaded to Cloudflare R2!`);
    } catch (err) {
      toast.dismiss('r2-webp');
      toast.error((err as Error).message || 'Upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleR2ThumbSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingThumb(true);
    try {
      toast.loading('Converting cover poster to WebP...', { id: 'r2-thumb' });
      const converted = await convertFilesToWebP([file]);
      toast.dismiss('r2-thumb');
      const fileToUpload = converted[0] || file;

      const publicUrl = await uploadFileToR2({
        file: fileToUpload,
        mediaType: 'image',
      });
      setThumbnailUrl(publicUrl);
      toast.success('Cover poster uploaded to Cloudflare R2!');
    } catch (err) {
      toast.dismiss('r2-thumb');
      toast.error((err as Error).message || 'Poster upload failed');
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Please enter a title for the media item');
      return;
    }
    if (!mediaUrl.trim()) {
      toast.error('Please upload or provide a media URL');
      return;
    }

    startTransition(async () => {
      const res = await createGalleryItem({
        title,
        description,
        mediaType,
        mediaUrl,
        thumbnailUrl: thumbnailUrl || (mediaType === 'image' ? mediaUrl : undefined),
        position,
        isPublished,
      });

      if (res.success) {
        toast.success(res.message);
        router.push('/admin/gallery');
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className='space-y-6 max-w-2xl bg-white p-6 sm:p-8 rounded-2xl border border-neutral-200 shadow-sm'
    >
      {/* Media Type Toggle */}
      <div className='space-y-2'>
        <Label className='text-xs font-bold uppercase tracking-wider text-neutral-600'>
          Select Media Type
        </Label>
        <div className='grid grid-cols-2 gap-3'>
          <button
            type='button'
            onClick={() => setMediaType('video')}
            className={`p-4 rounded-xl border-2 flex items-center justify-center gap-2.5 transition-all cursor-pointer font-bold text-xs ${
              mediaType === 'video'
                ? 'border-[#0F6F74] bg-[#0F6F74]/10 text-[#003020] shadow-2xs'
                : 'border-neutral-200 hover:border-neutral-300 text-neutral-600'
            }`}
          >
            <Video className={`w-4 h-4 ${mediaType === 'video' ? 'text-[#0F6F74]' : ''}`} />
            <span>Video Reel (MP4 / WebM)</span>
          </button>

          <button
            type='button'
            onClick={() => setMediaType('image')}
            className={`p-4 rounded-xl border-2 flex items-center justify-center gap-2.5 transition-all cursor-pointer font-bold text-xs ${
              mediaType === 'image'
                ? 'border-[#0F6F74] bg-[#0F6F74]/10 text-[#003020] shadow-2xs'
                : 'border-neutral-200 hover:border-neutral-300 text-neutral-600'
            }`}
          >
            <ImageIcon className={`w-4 h-4 ${mediaType === 'image' ? 'text-[#0F6F74]' : ''}`} />
            <span>High-Res Photo (WebP)</span>
          </button>
        </div>
      </div>

      {/* Title */}
      <div className='space-y-1.5'>
        <Label htmlFor='title' className='text-xs font-bold text-neutral-700'>
          Title <span className='text-red-500'>*</span>
        </Label>
        <Input
          id='title'
          placeholder='e.g. Janmashtami Special Kanha Ji Shringaar Darshan'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className='text-xs'
        />
      </div>

      {/* Description */}
      <div className='space-y-1.5'>
        <Label htmlFor='description' className='text-xs font-bold text-neutral-700'>
          Short Caption / Description (Optional)
        </Label>
        <Textarea
          id='description'
          placeholder='Brief description of the divine darshan, poshak, or festival...'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className='text-xs'
        />
      </div>

      {/* Media Upload Area (Cloudflare R2) */}
      <div className='space-y-3 p-4 rounded-xl bg-neutral-50 border border-neutral-200'>
        <div className='flex items-center justify-between gap-2'>
          <Label className='text-xs font-bold text-neutral-800 flex items-center gap-1.5'>
            <Film className='w-4 h-4 text-[#0F6F74]' />
            Upload {mediaType === 'video' ? 'Video File (Cloudflare R2)' : 'Photo'}
          </Label>
          {r2Status.checked && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                r2Status.configured
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {r2Status.configured ? 'Cloudflare R2 Connected' : 'R2 Setup Pending'}
            </span>
          )}
        </div>

        {r2Status.checked && !r2Status.configured && mediaType === 'video' && (
          <div className='p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2'>
            <AlertCircle className='w-4 h-4 text-amber-700 shrink-0 mt-0.5' />
            <div>
              <p className='font-bold'>Cloudflare R2 keys not set in `.env` yet</p>
              <p className='text-amber-800 mt-0.5'>
                Missing: <code className='font-mono'>{r2Status.missing.join(', ')}</code>. Add them to enable direct video uploads, or paste a direct MP4 URL below.
              </p>
            </div>
          </div>
        )}

        {mediaUrl ? (
          <div className='space-y-2'>
            <div className='p-3 bg-white rounded-xl border border-emerald-300 flex items-center justify-between'>
              <div className='flex items-center gap-2 overflow-hidden'>
                <CheckCircle2 className='w-4 h-4 text-emerald-600 shrink-0' />
                <span className='text-xs font-mono text-neutral-800 truncate'>{mediaUrl}</span>
              </div>
              <button
                type='button'
                onClick={() => setMediaUrl('')}
                className='text-xs text-red-600 hover:underline font-semibold shrink-0 ml-2'
              >
                Change
              </button>
            </div>

            {mediaType === 'video' ? (
              <video
                src={mediaUrl}
                controls
                className='w-full max-h-60 rounded-xl bg-black object-contain'
              />
            ) : (
              <div className='relative w-full h-48 rounded-xl overflow-hidden bg-neutral-200'>
                <Image src={mediaUrl} alt='preview' fill className='object-contain' />
              </div>
            )}
          </div>
        ) : (
          <div className='space-y-3'>
            {mediaType === 'video' || r2Status.configured ? (
              <label className='border-2 border-dashed border-neutral-300 hover:border-[#0F6F74] rounded-xl p-6 bg-white flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors'>
                <input
                  type='file'
                  accept={mediaType === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/*'}
                  onChange={handleR2MediaSelect}
                  disabled={uploadingMedia || (mediaType === 'video' && r2Status.checked && !r2Status.configured)}
                  className='hidden'
                />
                {uploadingMedia ? (
                  <div className='w-full max-w-xs space-y-2 text-center'>
                    <div className='flex items-center justify-center gap-2 text-xs font-bold text-[#003020]'>
                      <Loader2 className='w-4 h-4 animate-spin text-[#0F6F74]' />
                      <span>Uploading to Cloudflare R2... {uploadProgress}%</span>
                    </div>
                    <div className='w-full h-2 bg-neutral-200 rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-[#0F6F74] transition-all duration-200'
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className='px-4 py-2.5 rounded-lg bg-[#003020] text-white text-xs font-bold flex items-center gap-2 shadow-2xs hover:bg-[#003020]/90'>
                      <UploadCloud className='w-4 h-4' />
                      <span>
                        {mediaType === 'video' ? 'Choose Video File (R2 Direct)' : 'Choose Photo (R2 WebP)'}
                      </span>
                    </div>
                    <span className='text-[11px] text-neutral-500'>
                      {mediaType === 'video'
                        ? 'Supports MP4, WebM, MOV up to 100MB • Direct Cloudflare R2 streaming'
                        : 'Auto-converted to lightweight WebP before upload'}
                    </span>
                  </>
                )}
              </label>
            ) : (
              <UploadButton
                endpoint='imageUploader'
                appearance={{
                  button: 'bg-[#003020] text-white text-xs font-bold px-4 py-2.5 rounded-lg hover:bg-[#003020]/90 transition-colors shadow-2xs',
                  allowedContent: 'text-[11px] text-neutral-500 mt-1',
                  container: 'border-2 border-dashed border-neutral-300 rounded-xl p-6 bg-white flex flex-col items-center justify-center',
                }}
                onBeforeUploadBegin={async (files) => {
                  toast.loading('Converting image to lightweight WebP...', { id: 'webp-gallery' });
                  const webpFiles = await convertFilesToWebP(files);
                  toast.dismiss('webp-gallery');
                  return webpFiles;
                }}
                onClientUploadComplete={(res: any) => {
                  const uploaded = res?.[0];
                  const finalUrl = uploaded?.ufsUrl || uploaded?.url;
                  if (finalUrl) {
                    setMediaUrl(finalUrl);
                    toast.success('Photo uploaded successfully!');
                  }
                }}
                onUploadError={(error: Error) => {
                  toast.error(`Upload error: ${error.message}`);
                }}
              />
            )}

            <div className='text-center'>
              <span className='text-[10px] text-neutral-400 uppercase font-bold'>— OR enter direct URL —</span>
            </div>

            <Input
              placeholder={
                mediaType === 'video'
                  ? 'Paste direct video link (Cloudflare R2 / MP4 / WebM URL)'
                  : 'Paste direct image URL'
              }
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              className='text-xs bg-white'
            />
          </div>
        )}
      </div>

      {/* Optional Thumbnail Poster for Video */}
      {mediaType === 'video' && (
        <div className='space-y-2 p-4 rounded-xl bg-neutral-50 border border-neutral-200'>
          <div className='flex items-center justify-between'>
            <Label className='text-xs font-bold text-neutral-800 flex items-center gap-1.5'>
              <Sparkles className='w-3.5 h-3.5 text-amber-600' />
              Video Cover Poster Thumbnail (For Instant 0-Lag Loading)
            </Label>
            <span className='text-[10px] text-neutral-500'>Auto-converts to WebP</span>
          </div>

          {thumbnailUrl ? (
            <div className='flex items-center justify-between p-2.5 bg-white rounded-lg border border-neutral-200'>
              <div className='flex items-center gap-2'>
                <div className='relative w-10 h-10 rounded overflow-hidden'>
                  <Image src={thumbnailUrl} alt='thumb' fill className='object-cover' />
                </div>
                <span className='text-xs font-mono text-neutral-700 truncate max-w-xs'>
                  {thumbnailUrl}
                </span>
              </div>
              <button
                type='button'
                onClick={() => setThumbnailUrl('')}
                className='text-xs text-red-600 hover:underline font-semibold'
              >
                Remove
              </button>
            </div>
          ) : r2Status.configured ? (
            <label className='border border-dashed border-neutral-300 hover:border-[#0F6F74] rounded-lg p-3 bg-white flex flex-col items-center justify-center gap-1 cursor-pointer'>
              <input
                type='file'
                accept='image/*'
                onChange={handleR2ThumbSelect}
                disabled={uploadingThumb}
                className='hidden'
              />
              {uploadingThumb ? (
                <span className='text-xs font-semibold text-[#0F6F74] flex items-center gap-1.5'>
                  <Loader2 className='w-3.5 h-3.5 animate-spin' /> Uploading WebP poster to R2...
                </span>
              ) : (
                <span className='bg-[#0F6F74] text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-[#0F6F74]/90'>
                  Choose Cover Image (R2 WebP)
                </span>
              )}
            </label>
          ) : (
            <UploadButton
              endpoint='imageUploader'
              appearance={{
                button: 'bg-[#0F6F74] text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-[#0F6F74]/90 transition-colors',
                allowedContent: 'text-[10px] text-neutral-400 mt-0.5',
                container: 'border border-dashed border-neutral-300 rounded-lg p-3 bg-white flex flex-col items-center justify-center',
              }}
              onBeforeUploadBegin={async (files) => {
                toast.loading('Converting poster to WebP...', { id: 'webp-thumb' });
                const webpFiles = await convertFilesToWebP(files);
                toast.dismiss('webp-thumb');
                return webpFiles;
              }}
              onClientUploadComplete={(res: any) => {
                const uploaded = res?.[0];
                const finalUrl = uploaded?.ufsUrl || uploaded?.url;
                if (finalUrl) {
                  setThumbnailUrl(finalUrl);
                  toast.success('Cover poster uploaded in WebP!');
                }
              }}
              onUploadError={(error: Error) => {
                toast.error(`Thumbnail upload error: ${error.message}`);
              }}
            />
          )}
        </div>
      )}

      {/* Position & Status */}
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
        <div className='space-y-1.5'>
          <Label htmlFor='position' className='text-xs font-bold text-neutral-700'>
            Display Order Position
          </Label>
          <Input
            id='position'
            type='number'
            min='0'
            value={position}
            onChange={(e) => setPosition(Number(e.target.value || 0))}
            className='text-xs'
          />
          <span className='text-[10px] text-neutral-400'>
            Lower numbers appear first on homepage
          </span>
        </div>

        <div className='space-y-1.5 flex flex-col justify-end'>
          <label className='flex items-center gap-2 p-2.5 rounded-xl border border-neutral-200 bg-neutral-50 cursor-pointer select-none'>
            <input
              type='checkbox'
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className='h-4 w-4 rounded text-[#0F6F74] focus:ring-[#0F6F74]'
            />
            <div className='text-xs'>
              <span className='font-bold text-neutral-800'>Publish Live Immediately</span>
              <p className='text-[10px] text-neutral-500'>Uncheck to save as draft (hidden)</p>
            </div>
          </label>
        </div>
      </div>

      <div className='flex items-center justify-end gap-3 pt-4 border-t border-neutral-100'>
        <Button
          type='button'
          variant='outline'
          onClick={() => router.back()}
          disabled={isPending}
          className='text-xs'
        >
          Cancel
        </Button>
        <Button
          type='submit'
          disabled={isPending || uploadingMedia || uploadingThumb}
          className='bg-[#003020] hover:bg-[#003020]/90 text-white font-bold text-xs px-6 shadow-sm'
        >
          {isPending ? (
            <>
              <Loader2 className='w-3.5 h-3.5 animate-spin mr-1.5' />
              Saving Media...
            </>
          ) : (
            'Save to Gallery'
          )}
        </Button>
      </div>
    </form>
  );
}
