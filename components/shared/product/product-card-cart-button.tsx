'use client';

import { useState, useTransition, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Loader2, X, Ruler, Check } from 'lucide-react';
import { toast } from 'sonner';
import { addItemToCart } from '@/lib/actions/cart.action';
import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';
import {
  getColorHex,
  getColorDisplayName,
  getImageColor,
  getCleanImageUrl,
} from '@/lib/utils/color-utils';
import { sortSizesNumerically } from '@/lib/constants/sizes';

interface ProductCardCartButtonProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: string | number;
    images?: string[];
    sizes?: string[];
    colors?: string[];
    sizeVariants?: Array<{ size: string; price: string | number; stock?: number; colors?: string[] }>;
    stock: number;
  };
}

export default function ProductCardCartButton({ product }: ProductCardCartButtonProps) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);

  const isHindi = language === 'hi';
  const sortedSizes = Array.isArray(product.sizes) ? sortSizesNumerically(product.sizes) : [];
  const hasSizes = sortedSizes.length > 0;

  // Selected size state
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    hasSizes ? sortedSizes[0] : undefined
  );

  const cleanSize = (s?: string) => (s ? s.toLowerCase().replace(/no\.?/gi, '').trim() : '');

  const getVariant = (sizeName?: string) => {
    if (!sizeName || !product.sizeVariants || product.sizeVariants.length === 0) return null;
    const clean = cleanSize(sizeName);
    return product.sizeVariants.find((v) => {
      const vClean = cleanSize(v.size);
      return vClean === clean || v.size === sizeName;
    });
  };

  // Compute available colors based on selected size or product-level colors
  const getAvailableColorsForSize = (sizeName?: string): string[] => {
    const list: string[] = [];
    if (sizeName) {
      const variant = getVariant(sizeName);
      if (variant && Array.isArray(variant.colors)) {
        variant.colors.forEach((c) => {
          if (c && typeof c === 'string' && c.trim()) list.push(c.trim());
        });
      }
    }
    if (list.length === 0 && Array.isArray(product.colors)) {
      product.colors.forEach((c) => {
        if (c && typeof c === 'string' && c.trim()) list.push(c.trim());
      });
    }
    return Array.from(new Set(list));
  };

  const availableColors = getAvailableColorsForSize(selectedSize);

  // Selected color state
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);

  // Update selected color whenever selectedSize or availableColors changes
  useEffect(() => {
    if (availableColors.length > 0) {
      if (!selectedColor || !availableColors.includes(selectedColor)) {
        setSelectedColor(availableColors[0]);
      }
    } else {
      setSelectedColor(undefined);
    }
  }, [selectedSize, availableColors.length]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasConfigurableOptions = hasSizes || availableColors.length > 0;

  if (product.stock <= 0) {
    return (
      <button
        disabled
        className="w-full py-2 bg-neutral-100 text-neutral-400 font-medium text-xs rounded-lg cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        {t.product.outOfStock}
      </button>
    );
  }

  const getEffectiveVariantPrice = (sizeName?: string) => {
    if (sizeName) {
      const v = getVariant(sizeName);
      if (v && Number(v.price) > 0) return Number(v.price);
      if (v && Number((v as any).originalPrice) > 0) return Number((v as any).originalPrice);
    }
    if (Number(product.price) > 0) return Number(product.price);
    if (product.sizeVariants && product.sizeVariants.length > 0) {
      const valid = product.sizeVariants
        .map((x: any) => (Number(x.price) > 0 ? Number(x.price) : Number(x.originalPrice) || 0))
        .filter((n: number) => n > 0);
      if (valid.length > 0) return Math.min(...valid);
    }
    return 0;
  };

  const currentPriceNum = getEffectiveVariantPrice(selectedSize);
  const finalPriceString = currentPriceNum > 0 ? currentPriceNum.toString() : product.price.toString();

  // Find thumbnail matching selected color if tagged, or fallback to first image
  const matchedColorImage = (product.images || []).find((img) => {
    const tagged = getImageColor(img);
    return tagged && selectedColor && tagged.toLowerCase() === selectedColor.toLowerCase();
  });
  const activeThumbnail = matchedColorImage || product.images?.[0] || '/images/devotional/complete_shringar.webp';

  const handleCardButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (hasConfigurableOptions) {
      setIsOpen(true);
      return;
    }

    // Direct add for single-variant product
    handleExecuteAddToCart();
  };

  const handleExecuteAddToCart = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    startTransition(async () => {
      try {
        const formattedSize = selectedSize
          ? selectedSize.toLowerCase().includes('no')
            ? selectedSize
            : `${selectedSize} No.`
          : undefined;

        const res = await addItemToCart({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: finalPriceString,
          qty: 1,
          image: getCleanImageUrl(activeThumbnail),
          size: formattedSize,
          color: selectedColor,
        });

        if (!res.success) {
          toast.error(res.message, {
            style: { backgroundColor: '#DC2626', color: 'white' },
          });
        } else {
          const variantDesc = [
            formattedSize ? `${isHindi ? 'साइज़' : 'Size'} ${formattedSize}` : null,
            selectedColor ? (isHindi ? getColorDisplayName(selectedColor) : selectedColor) : null,
          ]
            .filter(Boolean)
            .join(' • ');

          const successMsg = isHindi
            ? `${variantDesc ? `(${variantDesc}) ` : ''}सेवा टोकरी में जोड़ा गया`
            : `${variantDesc ? `(${variantDesc}) ` : ''}Added to devotional cart`;

          toast.success(successMsg, {
            action: {
              label: isHindi ? 'टोकरी देखें' : 'Go To Cart',
              onClick: () => router.push('/cart'),
            },
          });
          setIsOpen(false);
        }
      } catch (err: any) {
        toast.error(err.message || 'Failed to add item to cart');
      }
    });
  };

  const displaySelectedSize = selectedSize
    ? isHindi
      ? selectedSize.toLowerCase().includes('no')
        ? selectedSize.replace(/no\.?/i, 'नं.')
        : `${selectedSize} नं.`
      : selectedSize.toLowerCase().includes('no')
      ? selectedSize
      : `${selectedSize} No.`
    : null;

  return (
    <>
      <button
        type="button"
        onClick={handleCardButtonClick}
        disabled={isPending}
        className="w-full py-2 px-2.5 gold-gradient-btn text-primary-container rounded-lg font-bold text-xs hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap min-w-0"
      >
        {isPending ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="whitespace-nowrap font-bold text-xs">{t.product.addToCart}</span>
        {hasSizes && (
          <span className="hidden sm:inline text-[10px] opacity-85 font-normal shrink-0">
            ({product.sizes!.length} {isHindi ? 'साइज़' : product.sizes!.length === 1 ? 'Size' : 'Sizes'})
          </span>
        )}
      </button>

      {/* Non-intrusive Size & Color Selection Bottom Sheet Portal */}
      {isOpen && mounted && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen(false);
          }}
        >
          <div
            className="w-full sm:max-w-md bg-[#FAF7F0] rounded-t-3xl sm:rounded-2xl border border-[#E6C16A] p-5 shadow-2xl space-y-4 animate-in slide-in-from-bottom duration-300 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with thumbnail, title, price and close button */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E6C16A]/40 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-[#E6C16A]/50 bg-white shrink-0 shadow-xs">
                  <Image
                    src={getCleanImageUrl(activeThumbnail)}
                    alt={product.name}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-[#003020] truncate">{product.name}</h4>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-sm font-extrabold text-[#003020]">
                      ₹{currentPriceNum > 0 ? currentPriceNum : product.price}
                    </span>
                    {displaySelectedSize && (
                      <span className="text-[11px] text-[#0F6F74] font-semibold">
                        {displaySelectedSize}
                      </span>
                    )}
                    {selectedColor && (
                      <span className="text-[11px] text-[#C88A20] font-semibold">
                        • {isHindi ? getColorDisplayName(selectedColor) : selectedColor}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full hover:bg-neutral-200/60 text-neutral-500 hover:text-neutral-900 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. Size Options (If Available) */}
            {hasSizes && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#003020] uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#C88A20]"></span>
                    {isHindi ? 'गोपाल जी का नाप चुनें' : 'Select Deity Size'}
                  </span>
                  {selectedSize && (
                    <span className="text-[11px] font-bold text-[#0F6F74]">
                      {displaySelectedSize}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {sortedSizes.map((size) => {
                    const isSelected = selectedSize === size;
                    const displayLabel = isHindi
                      ? size.toLowerCase().includes('no')
                        ? size.replace(/no\.?/i, 'नं.')
                        : `${size} नं.`
                      : size.toLowerCase().includes('no')
                      ? size
                      : `${size} No.`;
                    const vPrice = getEffectiveVariantPrice(size);

                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedSize(size);
                        }}
                        className={`p-2.5 text-xs font-semibold rounded-xl border-2 transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 shadow-2xs ${
                          isSelected
                            ? 'bg-[#003020] text-white border-[#003020] ring-2 ring-[#C88A20]'
                            : 'bg-white hover:bg-amber-50/60 text-[#003020] border-[#E6C16A]/70 hover:border-[#0F6F74]'
                        }`}
                      >
                        <span className="font-bold text-xs">{displayLabel}</span>
                        {vPrice > 0 && (
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                              isSelected
                                ? 'bg-white/20 text-[#F3D98F]'
                                : 'text-emerald-800 bg-emerald-50'
                            }`}
                          >
                            ₹{vPrice}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Color Options (If Available) */}
            {availableColors.length > 0 && (
              <div className="space-y-2 pt-1 border-t border-[#E6C16A]/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#003020] uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#0F6F74]"></span>
                    {isHindi ? 'रंग चुनें' : 'Select Color'}
                  </span>
                  {selectedColor && (
                    <span className="text-[11px] font-bold text-[#003020]">
                      {isHindi ? getColorDisplayName(selectedColor) : selectedColor}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const isSelected = selectedColor === col;
                    const hex = getColorHex(col);
                    const displayName = isHindi ? getColorDisplayName(col) : col;

                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedColor(col);
                        }}
                        className={`px-3 py-1.5 rounded-full border-2 text-xs font-semibold flex items-center gap-2 transition-all active:scale-95 shadow-2xs ${
                          isSelected
                            ? 'bg-white border-[#003020] ring-2 ring-[#C88A20] text-[#003020] font-bold'
                            : 'bg-white hover:bg-amber-50/50 border-neutral-300 text-neutral-700'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 inline-block"
                          style={{ backgroundColor: hex }}
                        />
                        <span>{displayName}</span>
                        {isSelected && <Check className="w-3 h-3 text-[#003020] stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Prominent Add to Cart Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleExecuteAddToCart}
                disabled={isPending}
                className="w-full py-3 px-4 gold-gradient-btn text-primary-container rounded-xl font-bold text-sm hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#003020]" />
                ) : (
                  <ShoppingBag className="w-4 h-4 text-[#003020]" />
                )}
                <span>
                  {isHindi
                    ? `सेवा टोकरी में जोड़ें • ₹${currentPriceNum > 0 ? currentPriceNum : product.price}`
                    : `Add to Devotional Cart • ₹${currentPriceNum > 0 ? currentPriceNum : product.price}`}
                </span>
              </button>
            </div>

            {/* Footer Size Guide Link */}
            {hasSizes && (
              <div className="flex items-center justify-between pt-1 border-t border-[#E6C16A]/30 text-xs">
                <Link
                  href="/size-chart"
                  onClick={() => setIsOpen(false)}
                  className="text-[#0F6F74] hover:text-[#0a4b4e] font-semibold flex items-center gap-1.5 hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  {isHindi ? 'नाप तालिका (0-10 नं.)' : 'Size Guide (0-10 No.)'}
                </Link>
                <span className="text-neutral-500 text-[11px]">
                  {isHindi ? 'नाप व रंग चुनकर टोकरी में जोड़ें' : 'Choose size & color above'}
                </span>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
