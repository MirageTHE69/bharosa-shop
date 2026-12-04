import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronRight, Package } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { listOrdersForUser } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';

export const metadata: Metadata = { title: 'My orders', robots: { index: false, follow: false } };

export default async function MyOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?redirect=/account/orders');
  const orders = await listOrdersForUser(user.id);

  return (
    <div className="bg-[#FBF9F4] min-h-[60vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#24291F]">My orders</h1>

        {orders.length === 0 ? (
          <div className="mt-6 bg-white rounded-2xl border border-[#E7E0CE] p-10 text-center">
            <Package className="w-10 h-10 mx-auto text-[#9AA093]" />
            <p className="mt-3 text-sm text-[#6B7263]">You haven&apos;t placed any orders yet.</p>
            <Link href="/#shop" className="inline-block mt-5 px-6 py-2.5 rounded-full bg-[#2A5C31] hover:bg-[#1F4725] text-white text-sm font-semibold">
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/order/${o.orderNumber}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-[#E7E0CE] hover:border-[#3F7D46]/50 hover:shadow-md p-4 sm:p-5 transition-all"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#24291F]">{o.orderNumber}</span>
                      <OrderStatusBadge status={o.status} />
                      <PaymentStatusBadge status={o.paymentStatus} method={o.paymentMethod} />
                    </div>
                    <div className="text-xs text-[#6B7263] mt-1 truncate">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                      {o.items.map((i) => i.title).join(', ')}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#24291F]">{formatINR(o.total)}</div>
                  <ChevronRight className="w-4 h-4 text-[#9AA093]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
