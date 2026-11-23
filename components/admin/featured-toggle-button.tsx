'use client';

import { useTransition } from 'react';
import { toggleProductFeatured } from '@/lib/actions/product.action';
import { toast } from 'sonner';
import { Star } from 'lucide-react';

export default function FeaturedToggleButton({
  id,
  isFeatured,
}: {
  id: string;
  isFeatured: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      const res = await toggleProductFeatured(id);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold transition-all cursor-pointer shadow-2xs select-none active:scale-95 disabled:opacity-60 ${
        isFeatured
          ? 'bg-amber-100/90 text-amber-900 border border-amber-300 hover:bg-amber-200'
          : 'bg-neutral-100 text-neutral-500 border border-neutral-200 hover:bg-neutral-200 hover:text-neutral-700'
      }`}
      title={isFeatured ? 'Featured on homepage. Click to unfeature.' : 'Not featured. Click to feature on homepage.'}
    >
      <Star className={`w-3 h-3 ${isFeatured ? 'fill-amber-500 text-amber-600' : 'text-neutral-400'}`} />
      <span>{isFeatured ? 'Featured' : 'Standard'}</span>
    </button>
  );
}

