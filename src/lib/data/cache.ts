import { revalidateTag, unstable_cache } from 'next/cache';
import { getAllCategories } from '@/lib/data/categories';
import { getApprovedProducts, getProductBySlug } from '@/lib/data/products';
import { getVendorBySlug, getVerifiedVendors } from '@/lib/data/vendors';
import type { Category } from '@/types/database';

// Public catalogue reads are cached for a short time so pages don't wait on
// several database round trips per visit. Anything that changes what the shop
// shows (approvals, edits, deletes) calls revalidateCatalog() to refresh at once.
const CATALOG_TAG = 'catalog';
const OPTIONS = { revalidate: 120, tags: [CATALOG_TAG] };

export const getCachedCategories = unstable_cache(() => getAllCategories(), ['categories'], OPTIONS);

export const getCachedApprovedProducts = unstable_cache(
  (options: { categorySlug?: string; vendorSlug?: string; limit?: number } = {}) => getApprovedProducts(options),
  ['approved-products'],
  OPTIONS
);

export const getCachedVerifiedVendors = unstable_cache((limit?: number) => getVerifiedVendors(limit), ['verified-vendors'], OPTIONS);

export const getCachedProductBySlug = unstable_cache((slug: string) => getProductBySlug(slug), ['product-by-slug'], OPTIONS);

export const getCachedVendorBySlug = unstable_cache((slug: string) => getVendorBySlug(slug), ['vendor-by-slug'], OPTIONS);

// Categories that currently have at least one product in the shop; empty ones
// stay hidden until they are stocked.
export const getCachedActiveCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const [categories, products] = await Promise.all([getAllCategories(), getApprovedProducts()]);
    const used = new Set(products.map((p) => p.category.id));
    return categories.filter((c) => used.has(c.id));
  },
  ['active-categories'],
  OPTIONS
);

export function revalidateCatalog() {
  revalidateTag(CATALOG_TAG);
}
