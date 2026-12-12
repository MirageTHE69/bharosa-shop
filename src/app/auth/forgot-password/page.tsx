import type { Metadata } from 'next';
import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/lib/constants';

export const metadata: Metadata = { title: 'Password Help' };

const subject = encodeURIComponent('Bharosa Shop password help');
const body = encodeURIComponent('Hello Bharosa Shop Support,\r\n\r\nI need help accessing my account.\r\n\r\nAccount email: \r\n');

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-center font-serif-display text-2xl font-bold text-[#24291F]">Get password help</h1>
      <p className="text-sm leading-relaxed text-[#6B7263]">
        Email Bharosa Shop support from your registered email address. Include the email address on your account and keep your password private.
      </p>
      <a
        href={`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`}
        className="block w-full rounded-full bg-[#C4611E] py-3 text-center text-sm font-semibold text-white hover:bg-[#A84E15]"
      >
        Draft email to support
      </a>
      <p className="text-center text-sm text-[#6B7263]">
        Review and send the draft in your email app, or write directly to <span className="font-semibold">{SUPPORT_EMAIL}</span>.
      </p>
      <p className="text-center text-sm">
        <Link href="/auth/sign-in" className="font-semibold text-[#3F7D46] hover:underline">Back to sign in</Link>
      </p>
    </div>
  );
}
