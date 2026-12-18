import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { getCachedActiveCategories, getCachedApprovedProducts, getCachedVerifiedVendors } from '@/lib/data/cache';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [categories, vendors, products] = await Promise.all([
    getCachedActiveCategories(),
    getCachedVerifiedVendors(8),
    getCachedApprovedProducts({ limit: 60 }),
  ]);

  return (
    <HomeClient categories={categories} vendors={vendors} products={products} />
  );
}
