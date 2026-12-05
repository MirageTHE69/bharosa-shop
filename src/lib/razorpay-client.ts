// Browser-side helpers for Razorpay Checkout (checkout.js).

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error('Could not load the payment window. Check your internet connection and try again.'));
      };
      document.body.appendChild(s);
    });
  }
  return loading;
}

export type PaymentOutcome = 'paid' | 'dismissed' | 'failed';

// Starts (or retries) payment for an order. Resolves once the customer pays,
// closes the window, or the server can't verify the payment.
export async function payForOrder(orderNumber: string): Promise<{ outcome: PaymentOutcome; message?: string }> {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/pay`, { method: 'POST' });
  const params = await res.json().catch(() => ({}));
  if (!res.ok) return { outcome: 'failed', message: params.error ?? 'Could not start the payment.' };

  await loadScript();

  return new Promise((resolve) => {
    let settled = false;
    // A failed attempt keeps the Razorpay window open for another try; remember why.
    let lastError: string | undefined;
    const done = (r: { outcome: PaymentOutcome; message?: string }) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };

    const rzp = new window.Razorpay!({
      key: params.keyId,
      order_id: params.razorpayOrderId,
      amount: params.amount,
      currency: params.currency,
      name: 'Bharosa Shop',
      description: `Order ${params.orderNumber}`,
      image: `${window.location.origin}/icon.png`,
      prefill: params.prefill,
      notes: { order_number: params.orderNumber },
      theme: { color: '#2A5C31' },
      handler: async (resp: RazorpayHandlerResponse) => {
        const v = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(resp),
        });
        const data = await v.json().catch(() => ({}));
        done(v.ok ? { outcome: 'paid' } : { outcome: 'failed', message: data.error });
      },
      modal: { ondismiss: () => done({ outcome: 'dismissed', message: lastError }) },
    });
    rzp.on('payment.failed', (resp) => {
      lastError = resp.error?.description;
    });
    rzp.open();
  });
}
