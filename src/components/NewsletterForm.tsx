'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

type State = 'idle' | 'sending' | 'done' | 'already' | 'invalid' | 'error';

// Footer newsletter sign-up: saves the email and confirms on the page.
export function NewsletterForm() {
  const { t, fontClass } = useLanguage();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<State>('idle');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setState(data.alreadySubscribed ? 'already' : 'done');
        setEmail('');
      } else {
        setState(data.error === 'invalid' ? 'invalid' : 'error');
      }
    } catch {
      setState('error');
    }
  };

  const message: Partial<Record<State, string>> = {
    done: t('footer.subscribed'),
    already: t('newsletter.already'),
    invalid: t('newsletter.invalid'),
    error: t('newsletter.error'),
  };
  const ok = state === 'done' || state === 'already';

  return (
    <div>
      <form onSubmit={submit} className="flex space-x-1.5">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state !== 'sending') setState('idle');
          }}
          placeholder={t('footer.emailPlaceholder')}
          aria-label={t('footer.emailPlaceholder')}
          required
          maxLength={120}
          className="w-full px-3 py-1.5 rounded-lg bg-white border border-transparent text-xs text-[#24291F] focus:ring-2 focus:ring-[#3F7D46] focus:outline-none"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="px-3 py-1.5 bg-[#C4611E] text-white text-xs font-semibold rounded-lg hover:bg-[#A84E15] disabled:opacity-60 transition-colors shrink-0 inline-flex items-center gap-1"
        >
          {state === 'sending' && <Loader2 className="w-3 h-3 animate-spin" />}
          <span className={fontClass}>{t('footer.join')}</span>
        </button>
      </form>
      {message[state] && (
        <p role="status" className={`mt-1.5 text-xs flex items-center gap-1 ${ok ? 'text-[#9FD3A6]' : 'text-[#F4A94D]'} ${fontClass}`}>
          {ok && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          {message[state]}
        </p>
      )}
    </div>
  );
}
