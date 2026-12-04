import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getOrderById } from '@/lib/orders';
import { formatINR } from '@/lib/pricing';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';
import { OrderAdminActions } from '@/components/admin/OrderAdminActions';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  return (
    <div className="space-y-5">
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-[#6B7263] hover:text-[#24291F]">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-[#FBF9F4] rounded-2xl p-4">
            <div className="font-semibold mb-1">Customer</div>
            <div className="text-[#5F665A]">{order.contact.name}<br />{order.contact.phone}<br />{order.contact.email}</div>
          </div>
          <div className="bg-[#FBF9F4] rounded-2xl p-4">
            <div className="font-semibold mb-1">Delivery address</div>
            <div className="text-[#5F665A]">
              {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />
              {order.address.landmark && <>Near {order.address.landmark}<br /></>}
              {order.address.city}, {order.address.state} {order.address.pincode}
            </div>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-[#6B7263] border-b border-[#E7E0CE]">
              <th className="py-2 font-semibold">Item</th><th className="py-2 font-semibold">Farmer</th>
              <th className="py-2 font-semibold text-right">Qty</th><th className="py-2 font-semibold text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.productId} className="border-b border-[#F0EADB]">
                <td className="py-2.5">{i.title}<div className="text-xs text-[#6B7263]">{[i.weight, i.batchCode].filter(Boolean).join(' · ')}</div></td>
                <td className="py-2.5 text-[#5F665A]">{i.vendorName}</td>
                <td className="py-2.5 text-right">{i.quantity} × {formatINR(i.price)}</td>
                <td className="py-2.5 text-right font-semibold">{formatINR(i.price * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-sm">
            <tr><td colSpan={3} className="pt-3 text-right text-[#6B7263]">Subtotal</td><td className="pt-3 text-right">{formatINR(order.subtotal)}</td></tr>
            <tr><td colSpan={3} className="text-right text-[#6B7263]">Shipping</td><td className="text-right">{order.shipping ? formatINR(order.shipping) : 'FREE'}</td></tr>
            <tr><td colSpan={3} className="pt-1 text-right font-bold">Total</td><td className="pt-1 text-right font-bold">{formatINR(order.total)}</td></tr>
          </tfoot>
        </table>

        <div className="text-xs text-[#6B7263]">
          Payment: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'}
          {order.razorpayOrderId && <> · Razorpay order <span className="font-mono">{order.razorpayOrderId}</span></>}
          {order.razorpayPaymentId && <> · payment <span className="font-mono">{order.razorpayPaymentId}</span></>}
          {order.paidAt && <> · paid {fmt(order.paidAt)}</>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl shadow-sm p-6">
          <h2 className="font-serif-display text-lg font-bold mb-3">Update order</h2>
          <OrderAdminActions orderId={order.id} status={order.status} paymentMethod={order.paymentMethod} paymentStatus={order.paymentStatus} />
        </div>
        <div className="bg-white rounded-3xl shadow-sm p-6">
          <h2 className="font-serif-display text-lg font-bold mb-3">History</h2>
          <ol className="space-y-2.5 text-sm">
            {[...order.history].reverse().map((h, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#2A5C31] shrink-0" />
                <span>
                  <span className="font-semibold capitalize">{h.status}</span>
                  <span className="text-[#6B7263]"> · {fmt(h.at)}</span>
                  {h.note && <span className="block text-xs text-[#6B7263]">{h.note}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
