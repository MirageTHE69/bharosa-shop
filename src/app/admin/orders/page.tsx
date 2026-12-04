import Link from 'next/link';
import { listOrdersForAdmin } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';

const FILTERS = [
  { label: 'All', href: '/admin/orders' },
  { label: 'New', href: '/admin/orders?status=placed' },
  { label: 'Confirmed', href: '/admin/orders?status=confirmed' },
  { label: 'Shipped', href: '/admin/orders?status=shipped' },
  { label: 'Delivered', href: '/admin/orders?status=delivered' },
  { label: 'Cancelled', href: '/admin/orders?status=cancelled' },
  { label: 'Payment pending', href: '/admin/orders?payment=pending' },
];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; payment?: string }> }) {
  const { status, payment } = await searchParams;
  const orders = await listOrdersForAdmin({ status, payment });
  const active = status ? `/admin/orders?status=${status}` : payment ? `/admin/orders?payment=${payment}` : '/admin/orders';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-serif-display text-2xl font-bold text-[#24291F]">Orders</h1>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${f.href === active ? 'bg-[#24291F] text-white' : 'bg-white border border-[#E7E0CE] text-[#24291F] hover:border-[#3F7D46]'}`}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="bg-white rounded-3xl p-8 text-center text-sm text-[#6B7263] shadow-sm">No orders here yet.</p>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden divide-y divide-[#F0EADB]">
          {orders.map((o) => (
            <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center gap-4 p-4 hover:bg-[#FBF9F4] transition-colors">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#24291F]">{o.orderNumber}</span>
                  <OrderStatusBadge status={o.status} />
                  <PaymentStatusBadge status={o.paymentStatus} method={o.paymentMethod} />
                </div>
                <div className="text-xs text-[#6B7263] mt-1 truncate">
                  {o.contact.name} · {o.address.city} ·{' '}
                  {new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                  {' · '}{o.items.reduce((n, i) => n + i.quantity, 0)} item(s)
                </div>
              </div>
              <div className="text-sm font-bold text-[#24291F]">{formatINR(o.total)}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
