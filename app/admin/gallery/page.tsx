import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '@/lib/auth-guard';
import { getGalleryItems, deleteGalleryItem } from '@/lib/actions/gallery.actions';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import DeleteDialog from '@/components/shared/delete-dialog';
import GalleryToggleButton from '@/components/admin/gallery-toggle-button';
import { Plus, Video, Image as ImageIcon, Film } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gallery & Video Reels CMS | Madhav Shringaar Admin',
};

export default async function AdminGalleryPage() {
  await requireAdmin();

  const res = await getGalleryItems({ isPublishedOnly: false });
  const items = res.items || [];

  return (
    <div className='space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
        <div>
          <h1 className='text-3xl font-bold text-primary flex items-center gap-2'>
            <Film className="w-8 h-8 text-[#0F6F74]" />
            Homepage Gallery &amp; Video Reels
          </h1>
          <p className='text-xs text-neutral-500 mt-1'>
            Manage photos, deity darshan reels, and poshak styling videos showcased on the homepage.
          </p>
        </div>
        <Button asChild className="bg-[#003020] hover:bg-[#003020]/90 text-white font-bold text-xs shadow-sm">
          <Link href='/admin/gallery/new'>
            <Plus className='w-4 h-4 mr-1.5' /> Add Photo / Video
          </Link>
        </Button>
      </div>

      <div className='bg-white shadow-md rounded-2xl border border-neutral-200 overflow-hidden'>
        {items.length === 0 ? (
          <div className='p-12 text-center space-y-3'>
            <div className='w-12 h-12 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center border border-amber-200'>
              <Film className='w-6 h-6' />
            </div>
            <h3 className='font-bold text-neutral-800 text-base'>No Gallery Media Added Yet</h3>
            <p className='text-xs text-neutral-500 max-w-sm mx-auto'>
              Upload your first deity poshak video reel or divine festival photo to feature it on the homepage.
            </p>
            <Button asChild size='sm' className="bg-[#0F6F74] text-white">
              <Link href='/admin/gallery/new'>
                <Plus className='w-4 h-4 mr-1' /> Add Media Now
              </Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader className='bg-neutral-50 text-xs'>
              <TableRow>
                <TableHead className='w-20'>PREVIEW</TableHead>
                <TableHead>TITLE</TableHead>
                <TableHead>TYPE</TableHead>
                <TableHead>STATUS</TableHead>
                <TableHead>POSITION</TableHead>
                <TableHead className='text-right'>ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className='text-xs'>
              {items.map((item: any) => (
                <TableRow key={item.id} className='hover:bg-neutral-50/60'>
                  <TableCell>
                    <div className='relative w-16 h-16 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0 flex items-center justify-center'>
                      {item.mediaType === 'video' ? (
                        item.thumbnailUrl ? (
                          <div className='relative w-full h-full'>
                            <Image
                              src={item.thumbnailUrl}
                              alt={item.title}
                              fill
                              sizes="64px"
                              className='object-cover'
                            />
                            <div className='absolute inset-0 bg-black/30 flex items-center justify-center text-white'>
                              <Video className='w-4 h-4' />
                            </div>
                          </div>
                        ) : (
                          <div className='w-full h-full bg-[#003020] text-white flex flex-col items-center justify-center'>
                            <Video className='w-5 h-5 text-amber-400' />
                            <span className='text-[8px] mt-0.5 font-bold uppercase'>Video</span>
                          </div>
                        )
                      ) : (
                        <Image
                          src={item.thumbnailUrl || item.mediaUrl}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className='object-cover'
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='font-bold text-neutral-900'>{item.title}</div>
                    {item.description && (
                      <p className='text-[11px] text-neutral-500 line-clamp-1 max-w-xs'>{item.description}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        item.mediaType === 'video'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-blue-50 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {item.mediaType === 'video' ? <Video className='w-3 h-3' /> : <ImageIcon className='w-3 h-3' />}
                      <span>{item.mediaType === 'video' ? 'Video Reel' : 'Photo'}</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <GalleryToggleButton id={item.id} isPublished={item.isPublished !== false} />
                  </TableCell>
                  <TableCell className='font-mono font-semibold text-neutral-600'>
                    #{item.position || 0}
                  </TableCell>
                  <TableCell className='text-right'>
                    <DeleteDialog id={item.id} action={deleteGalleryItem} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}

