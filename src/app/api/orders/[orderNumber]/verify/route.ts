import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getOrderByNumber, markOrderPaid } from '@/lib/orders';
import { verifyPaymentSignature } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

// Called by the browser after Razorpay Checkout succeeds. The order is only
// marked paid if the signature proves the payment came from Razorpay.
export async function POST(request: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { orderNumber } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const paymentId = String(body.razorpay_payment_id ?? '');
  const razorpayOrderId = String(body.razorpay_order_id ?? '');
  const signature = String(body.razorpay_signature ?? '');

  try {
    const order = await getOrderByNumber(orderNumber);
    if (!order || order.userId !== session.user.id) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (order.paymentStatus === 'paid') return NextResponse.json({ ok: true });
    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpayOrderId || !verifyPaymentSignature(razorpayOrderId, paymentId, signature)) {
      return NextResponse.json({ error: 'Payment could not be verified.' }, { status: 400 });
    }

    await markOrderPaid({ orderNumber }, { paymentId, signature, note: 'Verified at checkout' });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Payment verification failed:', err);
    return NextResponse.json({ error: 'Verification failed. If money was deducted it will be confirmed automatically.' }, { status: 503 });
  }
}
