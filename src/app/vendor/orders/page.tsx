import Link from 'next/link';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getOwnVendor } from '@/lib/data/vendors';
import { listOrdersForVendor } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';

export default async function VendorOrdersPage() {
  const user = await getCurrentUser();
  const vendor = user ? await getOwnVendor(user.id) : null;
  const orders = vendor ? await listOrdersForVendor(vendor.id) : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif-display text-2xl font-bold text-[#24291F]">Orders</h1>
        <p className="text-sm text-[#6B7263] mt-1">
          Orders that include your products. Online orders appear once they are paid; Cash on Delivery orders appear straight away.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center shadow-sm">
          <ShoppingBag className="w-10 h-10 mx-auto text-[#9AA093]" />
          <p className="mt-3 text-sm text-[#6B7263]">No orders yet. New orders for your products will show up here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden divide-y divide-[#F0EADB]">
          {orders.map((o) => (
            <Link key={o.id} href={`/vendor/orders/${o.orderNumber}`} className="flex items-center gap-4 p-4 hover:bg-[#FBF9F4] transition-colors">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#24291F]">{o.orderNumber}</span>
                  <OrderStatusBadge status={o.status} />
                  <PaymentStatusBadge status={o.paymentStatus} method={o.paymentMethod} />
                </div>
                <div className="text-xs text-[#6B7263] mt-1 truncate">
                  {new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                  {' · '}{o.address.city}{' · '}
                  {o.items.map((i) => `${i.quantity} × ${i.title}`).join(', ')}
                </div>
              </div>
              <div className="text-sm font-bold text-[#24291F]">{formatINR(o.vendorSubtotal)}</div>
              <ChevronRight className="w-4 h-4 text-[#9AA093]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
