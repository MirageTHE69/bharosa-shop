import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isCodEnabled, isRazorpayConfigured } from '@/lib/razorpay';
import { INDIAN_STATES } from '@/lib/indian-states';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?redirect=/checkout');

  return (
    <CheckoutClient
      defaults={{ name: user.profile.full_name ?? '', email: user.email ?? '' }}
      states={INDIAN_STATES}
      razorpayEnabled={isRazorpayConfigured()}
      codEnabled={isCodEnabled()}
    />
  );
}
