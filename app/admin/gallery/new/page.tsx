import { requireAdmin } from '@/lib/auth-guard';
import GalleryForm from './gallery-form';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Add New Gallery Media | Madhav Shringaar Admin',
};

export default async function NewGalleryItemPage() {
  await requireAdmin();

  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-3'>
        <Link
          href='/admin/gallery'
          className='p-2 rounded-full border border-neutral-200 hover:bg-neutral-100 text-neutral-600 transition-colors'
          title='Back to Gallery'
        >
          <ArrowLeft className='w-4 h-4' />
        </Link>
        <div>
          <h1 className='text-2xl font-bold text-primary'>Add Media to Gallery</h1>
          <p className='text-xs text-neutral-500'>Upload a devotional video reel or photo for the homepage showcase.</p>
        </div>
      </div>

      <GalleryForm />
    </div>
  );
}

