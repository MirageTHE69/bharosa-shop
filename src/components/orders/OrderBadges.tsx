import type { OrderStatus, PaymentStatus } from '@/lib/db/models/Order';

const ORDER_STYLE: Record<OrderStatus, string> = {
  placed: 'bg-[#FFF1DA] text-[#8A5200]',
  confirmed: 'bg-[#E3EEFB] text-[#1F4E8A]',
  shipped: 'bg-[#EDE6FA] text-[#5B3A9A]',
  delivered: 'bg-[#DDF0D8] text-[#1F5A27]',
  cancelled: 'bg-[#F1F1F1] text-[#6B6B6B]',
};

const PAYMENT_STYLE: Record<PaymentStatus, string> = {
  pending: 'bg-[#FFF1DA] text-[#8A5200]',
  paid: 'bg-[#DDF0D8] text-[#1F5A27]',
  failed: 'bg-[#FDE8E8] text-[#A12B2B]',
  refunded: 'bg-[#F1F1F1] text-[#6B6B6B]',
};

const base = 'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize whitespace-nowrap';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`${base} ${ORDER_STYLE[status]}`}>{status}</span>;
}

export function PaymentStatusBadge({ status, method }: { status: PaymentStatus; method: 'razorpay' | 'cod' }) {
  const label = status === 'pending' && method === 'cod' ? 'pay on delivery' : status === 'pending' ? 'payment pending' : status;
  return <span className={`${base} ${PAYMENT_STYLE[status]}`}>{label}</span>;
}
