import Link from 'next/link';
import { Users, Package, Clock, ShoppingBag, CreditCard, IndianRupee } from 'lucide-react';
import { getOrderStats } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { getAllVendors } from '@/lib/data/vendors';
import { getAllProductsForAdmin } from '@/lib/data/products';

export default async function AdminDashboardPage() {
  const [vendors, products, orderStats] = await Promise.all([getAllVendors(), getAllProductsForAdmin(), getOrderStats()]);

  const pendingVendors = vendors.filter((v) => v.status === 'pending').length;
  const pendingProducts = products.filter((p) => p.status === 'pending_review').length;

  return (
    <div className="space-y-6">
      <h1 className="font-serif-display text-2xl font-bold text-[#24291F]">Admin Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Orders to fulfil"
          value={orderStats.toFulfil}
          icon={ShoppingBag}
          href="/admin/orders?status=placed"
          highlight={orderStats.toFulfil > 0}
        />
        <StatCard label="Online payments pending" value={orderStats.awaitingPayment} icon={CreditCard} href="/admin/orders?payment=pending" />
        <StatCard label="Paid revenue (online + cash received)" value={formatINR(orderStats.paidRevenue)} icon={IndianRupee} href="/admin/orders" />
        <StatCard label={orderStats.total === 1 ? 'Total order' : 'Total orders'} value={orderStats.total} icon={ShoppingBag} href="/admin/orders" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Vendors" value={vendors.length} icon={Users} href="/admin/vendors" />
        <StatCard
          label="Pending Vendor Approvals"
          value={pendingVendors}
          icon={Clock}
          href="/admin/vendors?status=pending"
          highlight={pendingVendors > 0}
        />
        <StatCard
          label="Pending Product Reviews"
          value={pendingProducts}
          icon={Package}
          href="/admin/products?status=pending_review"
          highlight={pendingProducts > 0}
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  href,
  highlight,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`block rounded-3xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 ${
        highlight ? 'bg-[#FDF1E8]' : 'bg-white'
      }`}
    >
      <Icon className={`w-5 h-5 mb-2 ${highlight ? 'text-[#C4611E]' : 'text-[#6B7263]'}`} />
      <div className="text-2xl font-bold text-[#24291F]">{value}</div>
      <div className="text-xs text-[#6B7263]">{label}</div>
    </Link>
  );
}
