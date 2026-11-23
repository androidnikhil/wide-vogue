import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Film } from 'lucide-react';
import { getGalleryItems } from '@/lib/actions/gallery.actions';
import GallerySection from '@/components/shared/home/gallery-section';
import { getServerTranslations } from '@/lib/i18n/server';

export const metadata: Metadata = {
  title: 'Moments of Seva — Devotional Gallery & Video Reels | Madhav Shringaar',
  description:
    'Explore devotional Laddu Gopal Ji poshak showcases, Janmashtami darshan reels, and handcrafted shringaar photos from Madhav Shringaar.',
  alternates: {
    canonical: '/gallery',
  },
};

export default async function GalleryPage() {
  const [{ t }, galleryRes] = await Promise.all([
    getServerTranslations(),
    getGalleryItems({ isPublishedOnly: true }),
  ]);

  const items = galleryRes?.items || [];

  return (
    <div className="bg-[#FBF7EE] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F6F74] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-[#C88A20]" />
              <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#003020]">
                {t.home.momentsOfSeva}
              </h1>
            </div>
            <p className="text-sm sm:text-base text-[#003020]/70 max-w-2xl">
              {t.home.momentsSubtitle}
            </p>
          </div>

          <Link
            href="/search"
            className="inline-flex items-center justify-center bg-[#003020] text-[#F3D98F] px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-[#002518] shadow-sm shrink-0 self-start sm:self-auto"
          >
            Shop Shringaar Collection
          </Link>
        </div>

        <GallerySection
          items={items}
          title={t.home.momentsOfSeva}
          subtitle={t.home.momentsSubtitle}
          layout="grid"
        />
      </div>
    </div>
  );
}

