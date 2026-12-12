import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Account Settings',
  robots: { index: false, follow: false },
};

export default async function AccountSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?redirect=/account/settings');

  return (
    <div className="mx-auto min-h-[60vh] max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-serif-display text-2xl font-bold text-[#24291F] sm:text-3xl">Account Settings</h1>
      <section aria-labelledby="change-password-heading" className="mt-6 max-w-lg space-y-5 rounded-2xl border border-[#E7E0CE] bg-white p-6">
        <h2 id="change-password-heading" className="text-lg font-semibold text-[#24291F]">Change your password</h2>
        <ChangePasswordForm email={user.email} />
      </section>
    </div>
  );
}
