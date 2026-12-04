import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CheckCircle2, Clock, MapPin, Package } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getOrderByNumber } from '@/lib/orders';
import { isRazorpayConfigured } from '@/lib/razorpay';
import { formatINR } from '@/lib/pricing';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/constants';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/OrderBadges';
import { PayNowButton, PrintButton } from '@/components/orders/OrderActions';

interface OrderPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ placed?: string; payment?: string }>;
}

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false } };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export default async function OrderPage({ params, searchParams }: OrderPageProps) {
  const { orderNumber } = await params;
  const { placed, payment } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-in?redirect=/order/${encodeURIComponent(orderNumber)}`);

  const order = await getOrderByNumber(orderNumber);
  if (!order || (order.userId !== user.id && user.profile.role !== 'admin')) notFound();

  const awaitingOnlinePayment = order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid' && order.status !== 'cancelled';

  return (
    <div className="bg-[#FBF9F4]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        {placed && !awaitingOnlinePayment && (
          <div className="rounded-2xl bg-[#EEF5EA] border border-[#CFE2C9] p-5 flex gap-3 print:hidden">
            <CheckCircle2 className="w-6 h-6 text-[#2A5C31] shrink-0" />
            <div>
              <h1 className="font-serif-display text-xl font-bold text-[#24291F]">Thank you! Your order is placed.</h1>
              <p className="text-sm text-[#5F665A] mt-1">
                Order <strong>{order.orderNumber}</strong> is confirmed. We&apos;ll keep you updated on {order.contact.phone}.
              </p>
            </div>
          </div>
        )}

        {awaitingOnlinePayment && (
          <div className="rounded-2xl bg-[#FFF4E5] border border-[#F5D7A8] p-5 flex flex-col sm:flex-row sm:items-center gap-4 print:hidden">
            <Clock className="w-6 h-6 text-[#8A5200] shrink-0" />
            <div className="flex-1">
              <h2 className="font-serif-display text-lg font-bold text-[#24291F]">
                {order.paymentStatus === 'failed' ? 'Payment failed' : payment === 'pending' ? 'Payment not completed' : 'Payment pending'}
              </h2>
              <p className="text-sm text-[#5F665A] mt-0.5">
                Your order is saved. Complete the payment to confirm it. If money was already deducted, it will be confirmed automatically within a few minutes.
              </p>
            </div>
            {isRazorpayConfigured() && <PayNowButton orderNumber={order.orderNumber} label={`Pay ${formatINR(order.total)}`} />}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#E7E0CE] p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E7E0CE]">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#C4611E]">Order receipt</div>
              <div className="font-serif-display text-2xl font-bold text-[#24291F] mt-1">{order.orderNumber}</div>
              <div className="text-xs text-[#6B7263] mt-1">Placed {fmtDate(order.createdAt)}</div>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-2">
              <div className="flex gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} />
              </div>
              <PrintButton />
            </div>
          </div>

          <ul className="divide-y divide-[#F0EADB]">
            {order.items.map((item) => (
              <li key={item.productId} className="py-4 flex items-center gap-4">
                <img src={item.imageUrl ?? DEFAULT_PRODUCT_IMAGE} alt="" className="w-14 h-14 rounded-xl object-cover bg-[#F4EEE1] print:hidden" />
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${item.slug}`} className="text-sm font-semibold text-[#24291F] hover:text-[#2A5C31]">{item.title}</Link>
                  <div className="text-xs text-[#6B7263]">
                    {[item.weight, item.vendorName, item.batchCode && `Batch ${item.batchCode}`].filter(Boolean).join(' · ')}
                  </div>
                  <div className="text-xs text-[#6B7263]">{item.quantity} × {formatINR(item.price)}</div>
                </div>
                <div className="text-sm font-semibold">{formatINR(item.price * item.quantity)}</div>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#E7E0CE]">
            <div className="text-sm">
              <div className="flex items-center gap-1.5 font-semibold text-[#24291F] mb-1.5"><MapPin className="w-4 h-4 text-[#2A5C31]" /> Delivery address</div>
              <p className="text-[#5F665A] leading-relaxed">
                {order.contact.name}<br />
                {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />
                {order.address.landmark && <>Near {order.address.landmark}<br /></>}
                {order.address.city}, {order.address.state} {order.address.pincode}<br />
                {order.contact.phone} · {order.contact.email}
              </p>
            </div>
            <dl className="text-sm space-y-1.5">
              <div className="flex justify-between"><dt className="text-[#6B7263]">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#6B7263]">Shipping</dt><dd>{order.shipping === 0 ? 'FREE' : formatINR(order.shipping)}</dd></div>
              <div className="flex justify-between pt-2 border-t border-[#E7E0CE] text-base font-bold"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
              <div className="flex justify-between text-xs text-[#6B7263] pt-1">
                <dt>Payment</dt>
                <dd>{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)'}{order.razorpayPaymentId ? ` · ${order.razorpayPaymentId}` : ''}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 print:hidden">
          <Link href="/account/orders" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2A5C31] hover:bg-[#1F4725] text-white text-sm font-semibold">
            <Package className="w-4 h-4" /> My orders
          </Link>
          <Link href="/" className="inline-flex items-center px-5 py-2.5 rounded-full border border-[#E7E0CE] bg-white text-sm font-semibold text-[#24291F] hover:border-[#3F7D46]">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
