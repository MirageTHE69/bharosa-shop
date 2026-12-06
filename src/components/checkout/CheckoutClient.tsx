'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Banknote, CreditCard, Loader2, Lock, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useAppShell } from '@/context/AppShellContext';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/constants';
import { FREE_SHIPPING_THRESHOLD, formatINR, shippingForItems } from '@/lib/pricing';
import { payForOrder } from '@/lib/razorpay-client';

interface CheckoutClientProps {
  defaults: { name: string; email: string };
  states: string[];
  razorpayEnabled: boolean;
  codEnabled: boolean;
}

const input =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E7E0CE] text-sm text-[#24291F] placeholder-[#9AA093] focus:outline-none focus:border-[#3F7D46] focus:ring-2 focus:ring-[#3F7D46]/15';
const label = 'block text-xs font-semibold text-[#5F665A] mb-1.5';

export function CheckoutClient({ defaults, states, razorpayEnabled, codEnabled }: CheckoutClientProps) {
  const router = useRouter();
  const { cartItems, clearCart } = useAppShell();
  const [method, setMethod] = useState<'razorpay' | 'cod'>(razorpayEnabled ? 'razorpay' : 'cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shipping = shippingForItems(cartItems.map((i) => ({ price: i.product.price, quantity: i.quantity, freeShipping: i.product.free_shipping })));
  const total = subtotal + shipping;
  const noPaymentAvailable = !razorpayEnabled && !codEnabled;
  // The basket lives in localStorage, so it is only known after hydration.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!hydrated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 flex justify-center text-[#6B7263]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <ShoppingBag className="w-10 h-10 mx-auto text-[#9AA093]" />
        <h1 className="mt-4 font-serif-display text-2xl font-bold text-[#24291F]">Your basket is empty</h1>
        <p className="mt-2 text-sm text-[#6B7263]">Add some lab-tested products to continue to checkout.</p>
        <Link href="/#shop" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-[#2A5C31] text-white text-sm font-semibold hover:bg-[#1F4725]">
          Continue shopping
        </Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: { name: get('name'), phone: get('phone'), email: get('email') },
          address: { line1: get('line1'), line2: get('line2'), landmark: get('landmark'), city: get('city'), state: get('state'), pincode: get('pincode') },
          items: cartItems.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          paymentMethod: method,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push('/auth/sign-in?redirect=/checkout');
        return;
      }
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.');
        setSubmitting(false);
        return;
      }

      if (method === 'cod') {
        clearCart();
        router.push(`/order/${data.orderNumber}?placed=1`);
        return;
      }

      // Any payment problem lands on the order page, which offers "Pay now" again.
      const result = await payForOrder(data.orderNumber).catch(() => ({ outcome: 'failed' as const }));
      const flag = result.outcome === 'paid' ? 'placed=1' : 'payment=pending';
      // Clear only after the payment step, so the page behind the Razorpay window
      // keeps showing the order summary. An unpaid order can be paid from its page.
      clearCart();
      router.push(`/order/${data.orderNumber}?${flag}`);
    } catch {
      setError('Network problem. Please check your connection and try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FBF9F4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#24291F]">Checkout</h1>
        <p className="mt-1 text-sm text-[#6B7263] flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" /> Secure checkout · Prices confirmed by our server
        </p>

        <form onSubmit={submit} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: details */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white rounded-2xl border border-[#E7E0CE] p-5 sm:p-6">
              <h2 className="font-serif-display text-lg font-bold text-[#24291F] mb-4">Contact details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="name">Full name *</label>
                  <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={defaults.name} className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="phone">Mobile number *</label>
                  <input id="phone" name="phone" required inputMode="numeric" pattern="(\+?91)?[6-9][0-9]{9}" maxLength={13} autoComplete="tel" placeholder="10-digit mobile" title="10-digit Indian mobile number" className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="email">Email *</label>
                  <input id="email" name="email" type="email" required autoComplete="email" defaultValue={defaults.email} className={input} />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#E7E0CE] p-5 sm:p-6">
              <h2 className="font-serif-display text-lg font-bold text-[#24291F] mb-4">Delivery address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="line1">House no., building, street *</label>
                  <input id="line1" name="line1" required minLength={5} maxLength={200} autoComplete="address-line1" className={input} />
                </div>
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="line2">Area, locality</label>
                  <input id="line2" name="line2" maxLength={200} autoComplete="address-line2" className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="landmark">Landmark</label>
                  <input id="landmark" name="landmark" maxLength={120} className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="city">City / Town *</label>
                  <input id="city" name="city" required minLength={2} maxLength={80} autoComplete="address-level2" className={input} />
                </div>
                <div>
                  <label className={label} htmlFor="state">State *</label>
                  <select id="state" name="state" required defaultValue="" autoComplete="address-level1" className={input}>
                    <option value="" disabled>Select state</option>
                    {states.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className={label} htmlFor="pincode">PIN code *</label>
                  <input id="pincode" name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" title="6-digit PIN code" className={input} />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#E7E0CE] p-5 sm:p-6">
              <h2 className="font-serif-display text-lg font-bold text-[#24291F] mb-4">Payment</h2>
              <div className="space-y-3">
                <PayOption
                  checked={method === 'razorpay'}
                  disabled={!razorpayEnabled}
                  onSelect={() => setMethod('razorpay')}
                  icon={<CreditCard className="w-5 h-5" />}
                  title="Pay online"
                  desc={razorpayEnabled ? 'UPI, cards, net banking and wallets via Razorpay' : 'Coming soon'}
                />
                <PayOption
                  checked={method === 'cod'}
                  disabled={!codEnabled}
                  onSelect={() => setMethod('cod')}
                  icon={<Banknote className="w-5 h-5" />}
                  title="Cash on Delivery"
                  desc={codEnabled ? 'Pay in cash when your order arrives' : 'Not available'}
                />
              </div>
            </section>
          </div>

          {/* Right: summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28 bg-white rounded-2xl border border-[#E7E0CE] p-5 sm:p-6">
            <h2 className="font-serif-display text-lg font-bold text-[#24291F] mb-4">Order summary</h2>
            <ul className="divide-y divide-[#F0EADB] max-h-72 overflow-y-auto -mx-1 px-1">
              {cartItems.map(({ product, quantity }) => (
                <li key={product.id} className="py-3 flex items-center gap-3">
                  <img src={product.image_url ?? DEFAULT_PRODUCT_IMAGE} alt="" className="w-12 h-12 rounded-lg object-cover bg-[#F4EEE1]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#24291F] truncate">{product.title}</div>
                    <div className="text-xs text-[#6B7263]">{[product.weight, `Qty ${quantity}`].filter(Boolean).join(' · ')}</div>
                  </div>
                  <div className="text-sm font-semibold text-[#24291F]">{formatINR(product.price * quantity)}</div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 pt-4 border-t border-[#E7E0CE] space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-[#6B7263]">Subtotal</dt><dd className="font-semibold">{formatINR(subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-[#6B7263]">Shipping</dt>
                <dd className="font-semibold">{shipping === 0 ? <span className="text-[#3F7D46]">FREE</span> : formatINR(shipping)}</dd>
              </div>
              {shipping > 0 && (
                <p className="text-xs text-[#6B7263]">Add {formatINR(FREE_SHIPPING_THRESHOLD - subtotal)} more for free shipping.</p>
              )}
              <div className="flex justify-between pt-3 border-t border-[#E7E0CE] text-base font-bold">
                <dt>Total</dt><dd>{formatINR(total)}</dd>
              </div>
            </dl>

            {error && (
              <div role="alert" className="mt-4 px-3.5 py-2.5 rounded-xl bg-[#FDECEC] border border-[#F5C2C2] text-sm text-[#A12B2B]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || noPaymentAvailable}
              className="mt-5 w-full py-3.5 rounded-full bg-[#C4611E] hover:bg-[#A84E15] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {submitting ? 'Placing your order…' : method === 'cod' ? `Place order · ${formatINR(total)}` : `Pay ${formatINR(total)}`}
            </button>
            {noPaymentAvailable && <p className="mt-2 text-xs text-center text-[#A12B2B]">Ordering is temporarily unavailable.</p>}
            <p className="mt-3 text-[11px] text-[#6B7263] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3F7D46]" /> Every batch is lab-tested · Final prices confirmed at order
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}

const noopSubscribe = () => () => {};

function PayOption({ checked, disabled, onSelect, icon, title, desc }: {
  checked: boolean; disabled: boolean; onSelect: () => void; icon: React.ReactNode; title: string; desc: string;
}) {
  return (
    <label
      className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors ${
        disabled ? 'opacity-55 cursor-not-allowed border-[#E7E0CE]' : checked ? 'border-[#2A5C31] bg-[#EEF5EA] cursor-pointer' : 'border-[#E7E0CE] hover:border-[#3F7D46]/50 cursor-pointer'
      }`}
    >
      <input type="radio" name="paymentMethod" checked={checked} disabled={disabled} onChange={onSelect} className="accent-[#2A5C31]" />
      <span className="w-9 h-9 rounded-full bg-white border border-[#E7E0CE] text-[#2A5C31] flex items-center justify-center shrink-0">{icon}</span>
      <span>
        <span className="block text-sm font-semibold text-[#24291F]">{title}</span>
        <span className="block text-xs text-[#6B7263]">{desc}</span>
      </span>
    </label>
  );
}
