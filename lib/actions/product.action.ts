'use server'
import { auth } from '@/auth';
import { prisma } from '@/db/prisma';
import { convertToPlainObject, formatError } from "../utils";
import { LATEST_PRODUCT_LIMIT, PAGE_SIZE } from "../constants";
import { Prisma } from '@prisma/client';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { insertProductSchema, updateProductSchema } from '../validators';
import { z } from 'zod';
import { Product } from '@/types';

// Get latest products (Cached in Server RAM with tag revalidation)
export async function getLatestProducts() {
  const getCached = unstable_cache(
    async () => {
      const data = await prisma.product.findMany({
        where: { isPublished: true },
        take: Math.max(LATEST_PRODUCT_LIMIT || 4, 8),
        orderBy: { createdAt: 'desc' },
      });
      return convertToPlainObject(data) as unknown as Product[];
    },
    ['latest-products'],
    { revalidate: 3600, tags: ['products', 'latest-products'] }
  );

  return getCached();
}

// Get single product by its slug (Cached in Server RAM with tag revalidation)
export async function getProductBySlug(slug: string) {
  const getCached = unstable_cache(
    async () => {
      const data = await prisma.product.findFirst({
        where: { slug },
      });
      return convertToPlainObject(data) as unknown as Product;
    },
    ['product-by-slug', slug],
    { revalidate: 3600, tags: ['products', `product-${slug}`] }
  );

  return getCached();
}

// Get single product by it's ID
export async function getProductById(productId: string) {
    const data = await prisma.product.findFirst({
      where: { id: productId },
    });
  
    return convertToPlainObject(data) as unknown as Product;
  }
  
const STOP_WORDS = new Set([
  'for', 'the', 'and', 'with', 'in', 'of', 'to', 'a', 'an', 'at', 'on', 'by', 'from', 'ji', 'shri', 'sri', 'shree'
]);

const GENERIC_DOMAIN_WORDS = new Set([
  'laddu', 'laddoo', 'gopal', 'gopala', 'poshak', 'poshaks', 'dress', 'dresses', 'kanha', 'bal', 'thakurji', 'bhagwan', 'krishna'
]);

// Get all products
export async function getAllProducts({
  query,
  limit = PAGE_SIZE,
  page,
  category,
  price,
  rating,
  sort,
  size,
  isPublished,
}: {
  query: string;
  limit?: number;
  page: number;
  category?: string;
  price?: string;
  rating?: string;
  sort?: string;
  size?: string;
  isPublished?: boolean;
}) {
  // Category filter with parent-category / family matching
  let categoryFilter: Prisma.ProductWhereInput = {};
  if (category && category !== 'all') {
    const catLower = category.toLowerCase().trim();
    if (catLower === 'poshak') {
      categoryFilter = {
        OR: [
          { category: { equals: 'Poshak', mode: 'insensitive' } },
          { category: { contains: 'Poshak', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'mukut & bansuri') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Mukut', mode: 'insensitive' } },
          { category: { contains: 'Pagdi', mode: 'insensitive' } },
          { category: { contains: 'Bansuri', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'mukut & pagdi' || catLower === 'mukut' || catLower === 'pagdi') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Mukut', mode: 'insensitive' } },
          { category: { contains: 'Pagdi', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'bansuri') {
      categoryFilter = {
        category: { contains: 'Bansuri', mode: 'insensitive' },
      };
    } else if (catLower === 'jewellery & mala') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Jewellery', mode: 'insensitive' } },
          { category: { contains: 'Mala', mode: 'insensitive' } },
          { category: { contains: 'Haar', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'festive sets') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Festive', mode: 'insensitive' } },
          { category: { contains: 'Combo', mode: 'insensitive' } },
          { category: { contains: 'Shringar', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'seva essentials') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Seva', mode: 'insensitive' } },
          { category: { contains: 'Essentials', mode: 'insensitive' } },
          { category: { contains: 'Attar', mode: 'insensitive' } },
          { category: { contains: 'Itra', mode: 'insensitive' } },
          { category: { contains: 'Puja', mode: 'insensitive' } },
        ],
      };
    } else if (catLower === 'singhasan') {
      categoryFilter = {
        OR: [
          { category: { contains: 'Singhasan', mode: 'insensitive' } },
          { category: { contains: 'Jhula', mode: 'insensitive' } },
          { category: { contains: 'Bed', mode: 'insensitive' } },
        ],
      };
    } else {
      categoryFilter = { category: { equals: category, mode: 'insensitive' } };
    }
  }

  // Price filter
  const priceFilter: Prisma.ProductWhereInput =
    price && price !== 'all'
      ? {
          price: {
            gte: Number(price.split('-')[0]),
            lte: Number(price.split('-')[1]),
          },
        }
      : {};

  // Rating filter
  const ratingFilter =
    rating && rating !== 'all'
      ? {
          rating: {
            gte: Number(rating),
          },
        }
      : {};
      
  // Size filter (supports both "2" and "2 No." formats)
  const normalizedSize =
    size && size !== 'all'
      ? size.toLowerCase().replace(/no\.?/gi, '').replace(/\+/g, '').trim()
      : '';
  const sizeFilter = normalizedSize && size
    ? {
        sizes: {
          hasSome: Array.from(
            new Set([normalizedSize, `${normalizedSize} No.`, `${normalizedSize} no.`, size])
          ),
        },
      }
    : {};
  const publishedFilter = isPublished !== undefined ? { isPublished } : {};

  // Build array of secondary filters to combine cleanly without OR-collisions
  const baseConditions: Prisma.ProductWhereInput[] = [];
  if (Object.keys(categoryFilter).length > 0) baseConditions.push(categoryFilter);
  if (Object.keys(priceFilter).length > 0) baseConditions.push(priceFilter);
  if (Object.keys(ratingFilter).length > 0) baseConditions.push(ratingFilter);
  if (Object.keys(sizeFilter).length > 0) baseConditions.push(sizeFilter);
  if (Object.keys(publishedFilter).length > 0) baseConditions.push(publishedFilter);

  const buildWhereWithQuery = (qFilter?: Prisma.ProductWhereInput): Prisma.ProductWhereInput => {
    if (!qFilter || Object.keys(qFilter).length === 0) {
      return baseConditions.length > 0 ? { AND: baseConditions } : {};
    }
    return { AND: [qFilter, ...baseConditions] };
  };

  // Smart Search Query Filter with Multi-Tier Precision
  const trimmedQuery = query && query !== 'all' ? query.trim() : '';
  let queryFilter: Prisma.ProductWhereInput = {};

  if (trimmedQuery) {
    // 1. Check for Product ID search (e.g., #C4A94E77, C4A94E77, or full UUID)
    const cleanHex = trimmedQuery.replace(/^#/, '').toLowerCase().trim();
    let idMatches: string[] = [];

    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(cleanHex)) {
      idMatches = [cleanHex];
    } else if (/^[0-9a-f]{6,8}$/.test(cleanHex)) {
      try {
        const rows = await prisma.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM "Product" WHERE id::text ILIKE ${cleanHex + '%'} LIMIT 10
        `;
        idMatches = rows.map((r) => r.id);
      } catch {
        // Fallback silently to text search if queryRaw encounters an issue
      }
    }

    if (idMatches.length > 0) {
      queryFilter = {
        OR: [
          { id: { in: idMatches } },
          { name: { contains: trimmedQuery, mode: 'insensitive' } },
        ],
      };
    } else {
      // 2. Intelligent Keyword & Phrase Search
      const rawWords = trimmedQuery
        .split(/[\s,.-]+/)
        .map((w) => w.trim())
        .filter((w) => w.length > 1 || /^\d+$/.test(w));

      const filteredWords = rawWords.filter((w) => !STOP_WORDS.has(w.toLowerCase()));
      const effectiveWords = Array.from(
        new Set(filteredWords.length > 0 ? filteredWords : rawWords)
      );
      const specificWords = effectiveWords.filter(
        (w) => !GENERIC_DOMAIN_WORDS.has(w.toLowerCase())
      );

      const buildTermsAndFilter = (terms: string[]): Prisma.ProductWhereInput => {
        if (terms.length === 0) return {};
        return {
          AND: terms.map((term) => ({
            OR: [
              { name: { contains: term, mode: 'insensitive' } as Prisma.StringFilter },
              { slug: { contains: term, mode: 'insensitive' } as Prisma.StringFilter },
              { category: { contains: term, mode: 'insensitive' } as Prisma.StringFilter },
              { description: { contains: term, mode: 'insensitive' } as Prisma.StringFilter },
            ],
          })),
        };
      };

      // Tier A: Exact full phrase match (highest confidence)
      const exactPhraseFilter: Prisma.ProductWhereInput = {
        OR: [
          { name: { contains: trimmedQuery, mode: 'insensitive' } },
          { slug: { contains: trimmedQuery.toLowerCase().replace(/\s+/g, '-'), mode: 'insensitive' } },
          { description: { contains: trimmedQuery, mode: 'insensitive' } },
        ],
      };

      // Tier B: AND match across all effective words
      const allWordsFilter = buildTermsAndFilter(effectiveWords);

      // Tier C: AND match across specific/distinctive words (bypassing generic terms like Laddu, Gopal, Poshak)
      const specificWordsFilter =
        specificWords.length > 0 && specificWords.length < effectiveWords.length
          ? buildTermsAndFilter(specificWords)
          : null;

      try {
        // Check if exact phrase has results
        const exactCount = await prisma.product.count({
          where: buildWhereWithQuery(exactPhraseFilter),
        });

        if (exactCount > 0) {
          queryFilter = exactPhraseFilter;
        } else {
          // Check if all words AND has results
          const allWordsCount = await prisma.product.count({
            where: buildWhereWithQuery(allWordsFilter),
          });

          if (allWordsCount > 0) {
            queryFilter = allWordsFilter;
          } else if (specificWordsFilter) {
            // Check if specific/distinctive terms AND has results
            const specificCount = await prisma.product.count({
              where: buildWhereWithQuery(specificWordsFilter),
            });

            if (specificCount > 0) {
              queryFilter = specificWordsFilter;
            } else {
              // Tier D: Fallback OR across specific words
              queryFilter = {
                OR: specificWords.flatMap((word) => [
                  { name: { contains: word, mode: 'insensitive' } as Prisma.StringFilter },
                  { category: { contains: word, mode: 'insensitive' } as Prisma.StringFilter },
                ]),
              };
            }
          } else {
            // Tier E: Fallback OR across effective words
            queryFilter = {
              OR: effectiveWords.flatMap((word) => [
                { name: { contains: word, mode: 'insensitive' } as Prisma.StringFilter },
                { category: { contains: word, mode: 'insensitive' } as Prisma.StringFilter },
              ]),
            };
          }
        }
      } catch {
        // Safe fallback if count checks fail
        queryFilter = allWordsFilter;
      }
    }
  }

  const finalWhere = buildWhereWithQuery(queryFilter);

  const data = await prisma.product.findMany({
    where: finalWhere,
    orderBy:
      sort === 'lowest'
        ? { price: 'asc' }
        : sort === 'highest'
        ? { price: 'desc' }
        : sort === 'rating'
        ? { rating: 'desc' }
        : { createdAt: 'desc' },
    skip: (page - 1) * limit,
    take: limit,
  });

  const dataCount = await prisma.product.count({
    where: finalWhere,
  });
  
    return {
      data: data as any as Product[],
      totalPages: Math.ceil(dataCount / limit),
      totalCount: dataCount,
    };
  }

  // Delete a product
export async function deleteProduct(id: string) {
    try {
      const session = await auth();
      if (session?.user?.role !== 'admin') throw new Error('Unauthorized: Admin access required');
      const productExists = await prisma.product.findFirst({
        where: { id },
      });
  
      if (!productExists) throw new Error('Product not found');
  
      await prisma.product.delete({ where: { id } });
  
      revalidateTag('products', 'max');
      revalidatePath('/admin/products');
      revalidatePath('/');
  
      return {
        success: true,
        message: 'Product deleted successfully',
      };
    } catch (error) {
      return { success: false, message: formatError(error) };
    }
  }
  
function normalizeProductPricing(product: any) {
  if (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0) {
    const existingVariants = Array.isArray(product.sizeVariants) ? product.sizeVariants : [];
    const fallbackPrice = product.price && Number(product.price) > 0 ? String(product.price) : (product.originalPrice || '0');
    const fallbackOriginalPrice = product.originalPrice && Number(product.originalPrice) > 0 ? String(product.originalPrice) : fallbackPrice;

    const cleanedVariants = product.sizes.map((sz: string) => {
      const existing = existingVariants.find((v: any) => v.size === sz);
      const p = Number(existing?.price) || 0;
      const op = Number(existing?.originalPrice) || 0;
      const effectivePrice = p > 0 ? String(existing.price) : (op > 0 ? String(existing.originalPrice) : String(fallbackPrice));
      const effectiveOriginalPrice = op > 0 ? String(existing.originalPrice) : (p > 0 ? String(existing.price) : String(fallbackOriginalPrice));
      return {
        size: sz,
        price: effectivePrice,
        originalPrice: effectiveOriginalPrice,
        stock: existing?.stock !== undefined ? Number(existing.stock) : Number(product.stock || 0),
        colors: existing?.colors && Array.isArray(existing.colors) ? existing.colors : [],
      };
    });
    product.sizeVariants = cleanedVariants;

    const validPrices = cleanedVariants
      .map((v: any) => Number(v.price))
      .filter((n: number) => !isNaN(n) && n > 0);

    if (validPrices.length > 0) {
      const minPrice = Math.min(...validPrices);
      const matchingVariant = cleanedVariants.find((v: any) => Number(v.price) === minPrice);
      const minOriginalPrice = matchingVariant?.originalPrice ? Number(matchingVariant.originalPrice) : minPrice;

      if (Number(product.price || 0) <= 0) {
        product.price = minPrice.toFixed(2);
        product.originalPrice = (minOriginalPrice || minPrice).toFixed(2);
        if (minOriginalPrice > minPrice) {
          product.discountPercent = Math.round(((minOriginalPrice - minPrice) / minOriginalPrice) * 100);
        } else {
          product.discountPercent = 0;
        }
      }
    }
  }
  return product;
}

// Create a product
export async function createProduct(data: z.infer<typeof insertProductSchema>) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized: Admin access required');
    const product = normalizeProductPricing(insertProductSchema.parse(data));
    await prisma.product.create({ data: product });

    revalidateTag('products', 'max');
    revalidatePath('/admin/products');
    revalidatePath('/');

    return {
      success: true,
      message: 'Product created successfully',
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Update a product
export async function updateProduct(data: z.infer<typeof updateProductSchema>) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized: Admin access required');
    const product = normalizeProductPricing(updateProductSchema.parse(data));
    const productExists = await prisma.product.findFirst({
      where: { id: product.id },
    });

    if (!productExists) throw new Error('Product not found');

    await prisma.product.update({
      where: { id: product.id },
      data: product,
    });

    revalidateTag('products', 'max');
    revalidateTag(`product-${product.slug}`, 'max');
    revalidatePath('/admin/products');
    revalidatePath(`/product/${product.slug}`);
    revalidatePath('/');

    return {
      success: true,
      message: 'Product updated successfully',
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Get all categories (Cached in Server RAM with tag revalidation)
export async function getAllCategories() {
  const getCached = unstable_cache(
    async () => {
      const data = await prisma.product.groupBy({
        by: ['category'],
        _count: true,
      });
      return data;
    },
    ['all-categories'],
    { revalidate: 86400, tags: ['products', 'categories'] }
  );

  return getCached();
}

// Get featured products (Cached in Server RAM with tag revalidation)
export async function getFeaturedProducts() {
  const getCached = unstable_cache(
    async () => {
      const data = await prisma.product.findMany({
        where: { isFeatured: true, isPublished: true },
        orderBy: { createdAt: 'desc' },
        take: 12,
      });
      return convertToPlainObject(data);
    },
    ['featured-products'],
    { revalidate: 3600, tags: ['products', 'featured-products'] }
  );

  return getCached();
}

// Toggle product featured status
export async function toggleProductFeatured(id: string) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized');

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error('Product not found');

    const updated = await prisma.product.update({
      where: { id },
      data: { isFeatured: !product.isFeatured },
    });

    revalidateTag('products', 'max');
    revalidateTag('latest-products', 'max');
    revalidateTag('featured-products', 'max');
    revalidatePath('/admin/products');
    revalidatePath('/');
    revalidatePath(`/product/${product.slug}`);

    return {
      success: true,
      message: updated.isFeatured ? `Product "${product.name}" marked as Featured ⭐` : `Product "${product.name}" removed from Featured`,
      isFeatured: updated.isFeatured,
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
// Toggle product published status
export async function toggleProductPublished(id: string) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') throw new Error('Unauthorized');

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error('Product not found');

    const updated = await prisma.product.update({
      where: { id },
      data: { isPublished: !product.isPublished },
    });

    revalidateTag('products', 'max');
    revalidateTag('latest-products', 'max');
    revalidateTag('featured-products', 'max');
    revalidatePath('/admin/products');
    revalidatePath('/');
    revalidatePath(`/product/${product.slug}`);

    return {
      success: true,
      message: updated.isPublished ? 'Product is now Live!' : 'Product moved to Draft',
      isPublished: updated.isPublished,
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
