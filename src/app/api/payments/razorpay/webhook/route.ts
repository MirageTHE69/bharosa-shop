import { NextResponse } from 'next/server';
import { markOrderPaid, markPaymentStatus } from '@/lib/orders';
import { verifyWebhookSignature } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

// Razorpay → server notifications. Backs up the browser verification (e.g. if the
// customer closes the tab right after paying). Configure in Razorpay Dashboard →
// Webhooks with events: payment.captured, order.paid, payment.failed, refund.processed.
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-razorpay-signature'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    const payment = event?.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = payment?.order_id ?? event?.payload?.order?.entity?.id;
    if (!razorpayOrderId) return NextResponse.json({ ok: true });

    switch (event.event) {
      case 'payment.captured':
      case 'order.paid':
        if (payment?.id) await markOrderPaid({ razorpayOrderId }, { paymentId: payment.id, note: `Confirmed by Razorpay (${event.event})` });
        break;
      case 'payment.failed':
        await markPaymentStatus(razorpayOrderId, 'failed', payment?.error_description ?? 'Payment failed');
        break;
      case 'refund.processed':
        await markPaymentStatus(razorpayOrderId, 'refunded', 'Refund processed by Razorpay');
        break;
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Razorpay webhook handling failed:', err);
    // Non-2xx makes Razorpay retry later.
    return NextResponse.json({ error: 'Temporary failure' }, { status: 500 });
  }
}
