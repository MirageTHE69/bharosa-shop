'use client';

import { useState, useTransition } from 'react';
import { adminMarkCodPaid, adminSetOrderStatus } from '@/lib/actions/admin-orders';

// Next statuses an admin can move an order to.
const NEXT: Record<string, string[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function OrderAdminActions({
  orderId, status, paymentMethod, paymentStatus,
}: { orderId: string; status: string; paymentMethod: string; paymentStatus: string }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const options = NEXT[status] ?? [];
  const unpaidOnline = paymentMethod === 'razorpay' && paymentStatus !== 'paid';

  const run = (fn: () => Promise<{ error?: string }>) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (r.error) setError(r.error);
      else setNote('');
    });
  };

  return (
    <div className="space-y-3">
      {unpaidOnline && status !== 'cancelled' && (
        <p className="text-xs font-semibold text-[#8A5200] bg-[#FFF4E5] border border-[#F5D7A8] rounded-xl px-3 py-2">
          Payment not received yet. Confirm or ship this order only after the online payment shows as paid.
        </p>
      )}
      {options.length > 0 && (
        <>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (tracking number, reason for cancelling…)"
            maxLength={300}
            className="w-full px-3 py-2 rounded-xl bg-[#FBF9F4] border border-[#E7E0CE] text-sm focus:outline-none focus:border-[#3F7D46]"
          />
          <div className="flex flex-wrap gap-2">
            {options.map((s) => (
              <button
                key={s}
                disabled={pending}
                onClick={() => {
                  if (
                    paymentMethod === 'razorpay' && paymentStatus !== 'paid' && s !== 'cancelled' &&
                    !window.confirm('This online order has NOT been paid yet. Do you still want to mark it as ' + s + '?')
                  ) return;
                  run(() => adminSetOrderStatus(orderId, s, note));
                }}
                className={`px-4 py-2 rounded-full text-sm font-semibold capitalize disabled:opacity-60 transition-colors ${
                  s === 'cancelled' ? 'border border-red-200 text-red-600 hover:bg-red-50' : 'bg-[#2A5C31] hover:bg-[#1F4725] text-white'
                }`}
              >
                Mark {s}
              </button>
            ))}
          </div>
        </>
      )}
      {paymentMethod === 'cod' && paymentStatus === 'pending' && status !== 'cancelled' && (
        <button
          disabled={pending}
          onClick={() => run(() => adminMarkCodPaid(orderId))}
          className="px-4 py-2 rounded-full border border-[#2A5C31] text-[#2A5C31] text-sm font-semibold hover:bg-[#EEF5EA] disabled:opacity-60"
        >
          Mark cash received
        </button>
      )}
      {options.length === 0 && !(paymentMethod === 'cod' && paymentStatus === 'pending') && (
        <p className="text-sm text-[#6B7263]">No further actions for this order.</p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
