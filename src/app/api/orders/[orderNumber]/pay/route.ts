import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { attachRazorpayOrder, getOrderByNumber } from '@/lib/orders';
import { createRazorpayOrder, isRazorpayConfigured, razorpayKeyId } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

// Returns the parameters for Razorpay Checkout. Reuses the order's Razorpay
// order id, so a customer who closed the payment window can retry safely.
export async function POST(_request: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  if (!isRazorpayConfigured()) {
    return NextResponse.json({ error: 'Online payment is not available yet.' }, { status: 503 });
  }

  const { orderNumber } = await params;
  try {
    const order = await getOrderByNumber(orderNumber);
    if (!order || order.userId !== session.user.id) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (order.paymentMethod !== 'razorpay') return NextResponse.json({ error: 'This order is Cash on Delivery.' }, { status: 400 });
    if (order.paymentStatus === 'paid') return NextResponse.json({ error: 'This order is already paid.' }, { status: 409 });
    if (order.status === 'cancelled') return NextResponse.json({ error: 'This order was cancelled.' }, { status: 409 });

    let razorpayOrderId = order.razorpayOrderId;
    if (!razorpayOrderId) {
      const rz = await createRazorpayOrder(order.total, order.orderNumber, { order_number: order.orderNumber });
      razorpayOrderId = rz.id;
      await attachRazorpayOrder(order.orderNumber, rz.id);
    }

    return NextResponse.json({
      keyId: razorpayKeyId(),
      razorpayOrderId,
      amount: Math.round(order.total * 100),
      currency: 'INR',
      orderNumber: order.orderNumber,
      prefill: { name: order.contact.name, email: order.contact.email, contact: `+91${order.contact.phone}` },
    });
  } catch (err) {
    console.error('Starting payment failed:', err);
    return NextResponse.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
  }
}
