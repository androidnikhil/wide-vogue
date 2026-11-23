'use server';

import { prisma } from '@/db/prisma';
import { auth } from '@/auth';
import { revalidatePath, revalidateTag } from 'next/cache';
import { convertToPlainObject, formatError } from '../utils';

export interface GalleryItemData {
  id?: string;
  title: string;
  description?: string | null;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  thumbnailUrl?: string | null;
  isPublished?: boolean;
  position?: number;
}

// Get gallery items with optional limit (supports fallback if table not yet migrated)
export async function getGalleryItems({
  isPublishedOnly = true,
  limit,
}: {
  isPublishedOnly?: boolean;
  limit?: number;
} = {}) {
  try {
    const whereClause: any = {};
    if (isPublishedOnly) {
      whereClause.isPublished = true;
    }

    const [items, totalCount] = await Promise.all([
      (prisma as any).galleryItem.findMany({
        where: whereClause,
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        ...(limit ? { take: limit } : {}),
      }),
      (prisma as any).galleryItem.count({ where: whereClause }),
    ]);

    return {
      success: true,
      items: convertToPlainObject(items),
      totalCount,
    };
  } catch (error) {
    console.warn('[Gallery Warning] Could not query GalleryItem table yet:', (error as Error).message);
    return {
      success: true,
      items: [],
      totalCount: 0,
    };
  }
}

// Create new Gallery Item
export async function createGalleryItem(data: {
  title: string;
  description?: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  thumbnailUrl?: string;
  position?: number;
  isPublished?: boolean;
}) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized');

    if (!data.title?.trim()) throw new Error('Title is required');
    if (!data.mediaUrl?.trim()) throw new Error('Media file URL is required');

    const created = await (prisma as any).galleryItem.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        mediaType: data.mediaType || 'image',
        mediaUrl: data.mediaUrl.trim(),
        thumbnailUrl: data.thumbnailUrl?.trim() || (data.mediaType === 'image' ? data.mediaUrl.trim() : null),
        position: data.position !== undefined ? Number(data.position) : 0,
        isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : true,
      },
    });

    revalidatePath('/');
    revalidatePath('/gallery');
    revalidatePath('/admin/gallery');

    return {
      success: true,
      message: 'Gallery media added successfully!',
      item: convertToPlainObject(created),
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Delete Gallery Item
export async function deleteGalleryItem(id: string) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized');

    await (prisma as any).galleryItem.delete({
      where: { id },
    });

    revalidatePath('/');
    revalidatePath('/gallery');
    revalidatePath('/admin/gallery');

    return { success: true, message: 'Gallery item deleted successfully' };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Toggle Live/Draft status for Gallery Item
export async function toggleGalleryItemPublished(id: string) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized');

    const item = await (prisma as any).galleryItem.findUnique({ where: { id } });
    if (!item) throw new Error('Gallery item not found');

    const updated = await (prisma as any).galleryItem.update({
      where: { id },
      data: { isPublished: !item.isPublished },
    });

    revalidatePath('/');
    revalidatePath('/gallery');
    revalidatePath('/admin/gallery');

    return {
      success: true,
      message: updated.isPublished ? 'Gallery media is now Live!' : 'Moved to Draft',
      isPublished: updated.isPublished,
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

