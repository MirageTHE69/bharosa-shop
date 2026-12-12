'use client';

import { useActionState } from 'react';
import { changePassword } from '@/lib/actions/auth';

const inputClass = 'w-full rounded-lg bg-[#F4EEE1] px-3.5 py-2.5 text-sm text-[#24291F] focus:outline-none focus:ring-2 focus:ring-[#3F7D46]';
const labelClass = 'mb-1 block text-xs font-semibold text-[#6B7263]';

export function ChangePasswordForm({ email }: { email: string | null }) {
  const [state, submit, pending] = useActionState(changePassword, {});

  return (
    <form action={submit} className="space-y-4">
      {email && <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />}
      <div>
        <label htmlFor="current-password" className={labelClass}>Current password</label>
        <input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="new-password" className={labelClass}>New password</label>
        <input id="new-password" name="newPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={72} className={inputClass} />
      </div>
      <div>
        <label htmlFor="confirm-password" className={labelClass}>Confirm new password</label>
        <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={72} className={inputClass} />
      </div>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state.updated && <p role="status" className="rounded-lg bg-[#EEF5EA] p-3 text-sm text-[#2A5C31]">Your password has been changed.</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-[#2A5C31] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1F4725] disabled:opacity-60">
        {pending ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}
