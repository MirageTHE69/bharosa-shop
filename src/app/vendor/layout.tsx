import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Package, PlusCircle, UserCircle, Home, ShoppingBag, Settings, LogOut } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { signOut } from '@/lib/actions/auth';
import { getOwnVendor } from '@/lib/data/vendors';

const navItems = [
  { href: '/vendor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/vendor/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/vendor/products', label: 'My Products', icon: Package },
  { href: '/vendor/products/new', label: 'Add Product', icon: PlusCircle },
  { href: '/vendor/profile', label: 'Profile', icon: UserCircle },
  { href: '/account/settings', label: 'Account Settings', icon: Settings },
];

// Private pages: keep them out of search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const currentUser = await getCurrentUser();

  if (!currentUser) redirect('/auth/sign-in?redirect=/vendor/dashboard');
  if (currentUser.profile.role !== 'vendor' && currentUser.profile.role !== 'admin') {
    redirect('/');
  }

  const vendor = await getOwnVendor(currentUser.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F4]">
      <header className="border-b border-white/10 bg-[#24291F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FBF9F4] p-0.5 shrink-0">
              <img src="/logo-icon.png" alt="" className="w-full h-full" />
            </div>
            <span className="font-serif-display text-lg font-bold text-white">
              Bharosa <span className="text-white/60 font-sans-body text-sm font-normal">Vendor Panel</span>
            </span>
          </Link>
          <div className="flex items-center gap-5">
          <Link href="/" className="text-sm text-white/70 hover:text-white flex items-center space-x-1.5">
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Store</span>
          </Link>
          <form action={signOut}>
            <button type="submit" className="text-sm text-white/70 hover:text-white flex items-center space-x-1.5">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </form>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <nav className="bg-white rounded-3xl p-2 space-y-1 shadow-sm">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#24291F] hover:bg-[#F4EEE1] transition-colors"
              >
                <item.icon className="w-4 h-4 text-[#6B7263]" />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {!vendor && (
            <div className="bg-[#F4EEE1] rounded-3xl p-5 text-sm text-[#24291F]">
              You haven&apos;t submitted a seller application yet. Use the &quot;Sell With Us&quot; button
              in the main navigation to register as a vendor.
            </div>
          )}

          {vendor && vendor.status === 'pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-800">
              <strong>Pending Verification.</strong> Our team is reviewing your application. You&apos;ll
              be able to add products once an admin verifies your account.
            </div>
          )}

          {vendor && vendor.status === 'rejected' && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-sm text-red-800">
              <strong>Application Rejected.</strong>{' '}
              {vendor.rejection_reason || 'Please contact support for details.'}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
