'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, Loader2, Printer } from 'lucide-react';
import { payForOrder } from '@/lib/razorpay-client';

export function PayNowButton({ orderNumber, label }: { orderNumber: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pay = async () => {
    setBusy(true);
    setMessage(null);
    const result = await payForOrder(orderNumber).catch((e: Error) => ({ outcome: 'failed' as const, message: e.message }));
    setBusy(false);
    if (result.outcome === 'paid') {
      router.replace(`/order/${orderNumber}?placed=1`);
      router.refresh();
    } else if (result.message) {
      setMessage(result.message);
    }
  };

  return (
    <div>
      <button
        onClick={pay}
        disabled={busy}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C4611E] hover:bg-[#A84E15] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
        {label}
      </button>
      {message && <p className="mt-2 text-xs text-[#A12B2B]">{message}</p>}
    </div>
  );
}

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E7E0CE] bg-white hover:border-[#3F7D46] text-sm font-semibold text-[#24291F] transition-colors print:hidden"
    >
      <Printer className="w-4 h-4" /> Print receipt
    </button>
  );
}
