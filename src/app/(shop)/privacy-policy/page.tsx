import type { Metadata } from 'next';
import { SUPPORT_EMAIL } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif-display text-3xl font-bold text-[#24291F]">Privacy Policy</h1>
      <div className="mt-6 space-y-6 rounded-2xl border border-[#E7E0CE] bg-white p-6 text-sm leading-relaxed text-[#6B7263]">
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">Your account</h2>
          <p>Bharosa Shop uses your email address and account details to let you sign in and access your orders. Passwords are stored as hashes. If you contact support, we use the information in your message to help with your request.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">Orders and payments</h2>
          <p>At checkout, we collect your name, email address, phone number and delivery address to process and fulfil your order. When you choose online payment, Razorpay handles the payment. Bharosa Shop stores the order and payment status so you can track the purchase.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">Cookies and browser storage</h2>
          <p>We use a session cookie to keep you signed in. Your shopping cart and language preference are saved in your browser.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-[#24291F]">Contact us</h2>
          <p>For questions about your information, email <a className="font-semibold text-[#3F7D46] underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
        </section>
      </div>
    </article>
  );
}
