import { ShopChrome } from '@/components/ShopChrome';
import { getCurrentUser } from '@/lib/auth';
import { getCachedActiveCategories, getCachedApprovedProducts } from '@/lib/data/cache';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [currentUser, verifyProducts, footerCategories] = await Promise.all([
    getCurrentUser(),
    getCachedApprovedProducts({ limit: 8 }).catch(() => []),
    getCachedActiveCategories().catch(() => []),
  ]);

  return (
    <ShopChrome
      user={currentUser ? { fullName: currentUser.profile.full_name, email: currentUser.email, role: currentUser.profile.role } : null}
      verifyProducts={verifyProducts}
      footerCategories={footerCategories}
    >
      {children}
    </ShopChrome>
  );
}
