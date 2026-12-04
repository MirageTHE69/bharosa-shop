import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { CheckoutError, createOrder } from '@/lib/orders';
import { isCodEnabled, isRazorpayConfigured } from '@/lib/razorpay';
import { INDIAN_STATES } from '@/lib/indian-states';

export const dynamic = 'force-dynamic';

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Creates the order from the signed-in user's basket. Prices are recalculated on
// the server. For online payment the client then calls /api/orders/[n]/pay.
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Please sign in to place your order.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const contact = (body.contact ?? {}) as Record<string, unknown>;
  const address = (body.address ?? {}) as Record<string, unknown>;
  const name = str(contact.name, 80);
  const phone = str(contact.phone, 15).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const email = str(contact.email, 120).toLowerCase();
  const line1 = str(address.line1);
  const city = str(address.city, 80);
  const state = str(address.state, 60);
  const pincode = str(address.pincode, 6);
  const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : body.paymentMethod === 'razorpay' ? 'razorpay' : null;

  const errors: string[] = [];
  if (name.length < 2) errors.push('Enter your full name.');
  if (!/^[6-9]\d{9}$/.test(phone)) errors.push('Enter a valid 10-digit mobile number.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Enter a valid email address.');
  if (line1.length < 5) errors.push('Enter your house / street address.');
  if (city.length < 2) errors.push('Enter your city.');
  if (!INDIAN_STATES.includes(state)) errors.push('Select your state.');
  if (!/^[1-9]\d{5}$/.test(pincode)) errors.push('Enter a valid 6-digit PIN code.');
  if (!paymentMethod) errors.push('Choose a payment method.');
  else if (paymentMethod === 'razorpay' && !isRazorpayConfigured()) errors.push('Online payment is not available yet. Please choose Cash on Delivery.');
  else if (paymentMethod === 'cod' && !isCodEnabled()) errors.push('Cash on Delivery is not available. Please pay online.');
  if (errors.length) return NextResponse.json({ error: errors[0], errors }, { status: 400 });

  const items = Array.isArray(body.items)
    ? body.items.slice(0, 50).map((i: Record<string, unknown>) => ({ productId: String(i?.productId ?? ''), quantity: Number(i?.quantity) }))
    : [];

  try {
    const order = await createOrder({
      userId: session.user.id,
      contact: { name, phone, email },
      address: { line1, line2: str(address.line2), landmark: str(address.landmark, 120), city, state, pincode },
      items,
      paymentMethod: paymentMethod!,
    });
    return NextResponse.json({ orderNumber: order.orderNumber, total: order.total, paymentMethod: order.paymentMethod });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error('Checkout failed:', err);
    return NextResponse.json({ error: "We couldn't place your order right now. Please try again in a moment." }, { status: 503 });
  }
}
