import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin, Phone } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getOwnVendor } from '@/lib/data/vendors';
import { getOrderForVendor } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/constants';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export default async function VendorOrderDetailPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await getCurrentUser();
  const vendor = user ? await getOwnVendor(user.id) : null;
  const order = vendor ? await getOrderForVendor(orderNumber, vendor.id) : null;
  if (!order) notFound();

  return (
    <div className="space-y-5">
      <Link href="/vendor/orders" className="inline-flex items-center gap-1.5 text-sm text-[#6B7263] hover:text-[#24291F]">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>

      <div className="bg-white rounded-3xl shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h1 className="font-serif-display text-2xl font-bold text-[#24291F]">{order.orderNumber}</h1>
            <p className="text-xs text-[#6B7263] mt-1">Placed {fmt(order.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} />
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-[#24291F] mb-2">Your items in this order</h2>
          <ul className="divide-y divide-[#F0EADB]">
            {order.items.map((i) => (
              <li key={i.productId} className="py-3 flex items-center gap-3">
                <img src={i.imageUrl ?? DEFAULT_PRODUCT_IMAGE} alt="" className="w-12 h-12 rounded-xl object-cover bg-[#F4EEE1]" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#24291F]">{i.title}</div>
                  <div className="text-xs text-[#6B7263]">{[i.weight, i.batchCode && `Batch ${i.batchCode}`].filter(Boolean).join(' · ')}</div>
                </div>
                <div className="text-sm text-[#5F665A]">{i.quantity} × {formatINR(i.price)}</div>
                <div className="w-20 text-right text-sm font-semibold">{formatINR(i.price * i.quantity)}</div>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-3 border-t border-[#E7E0CE] text-sm font-bold">
            <span>Your items total</span>
            <span>{formatINR(order.vendorSubtotal)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-[#FBF9F4] rounded-2xl p-4">
            <div className="flex items-center gap-1.5 font-semibold mb-1"><MapPin className="w-4 h-4 text-[#2A5C31]" /> Deliver to</div>
            <div className="text-[#5F665A]">
              {order.contact.name}<br />
              {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />
              {order.address.landmark && <>Near {order.address.landmark}<br /></>}
              {order.address.city}, {order.address.state} {order.address.pincode}
            </div>
          </div>
          <div className="bg-[#FBF9F4] rounded-2xl p-4">
            <div className="flex items-center gap-1.5 font-semibold mb-1"><Phone className="w-4 h-4 text-[#2A5C31]" /> Customer contact</div>
            <div className="text-[#5F665A]">{order.contact.phone}</div>
            <div className="mt-2 text-xs text-[#6B7263]">
              Payment: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid online'}
              {order.paidAt && <> · {fmt(order.paidAt)}</>}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#6B7263]">Order status is updated by the Bharosa team. Contact us if anything about this order needs to change.</p>
      </div>
    </div>
  );
}
