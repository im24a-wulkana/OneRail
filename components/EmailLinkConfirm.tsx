'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { safeNext } from '@/lib/safeNext';
import SignInLink from './SignInLink';
import { useSession } from './SessionProvider';

const post = (path: string, token: string) =>
  fetch(`/api/auth/email/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });

type State =
  | { step: 'checking' }
  | { step: 'ready'; email: string; removesPassword: boolean }
  | { step: 'invalid'; message: string };

const EXPIRED = 'This link has expired or was already used.';

/** Where the emailed link lands. The token is in the part of the URL after #. */
export default function EmailLinkConfirm() {
  const [state, setState] = useState<State>({ step: 'checking' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const token = useRef('');
  const router = useRouter();
  const { refresh } = useSession();

  useEffect(() => {
    token.current = window.location.hash.slice(1);
    post('check', token.current)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(({ link }) =>
        setState(link ? { step: 'ready', ...link } : { step: 'invalid', message: EXPIRED }),
      )
      .catch(() =>
        setState({ step: 'invalid', message: 'The link could not be checked. Reload to try again.' }),
      );
  }, []);

  const signIn = async () => {
    setIsSubmitting(true);
    try {
      const res = await post('confirm', token.current);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setState({ step: 'invalid', message: data?.error ?? EXPIRED });
        return;
      }
      await refresh();
      router.replace(
        safeNext(new URLSearchParams(window.location.search).get('next')) ?? '/for-you',
      );
      router.refresh();
    } catch {
      setState({ step: 'invalid', message: 'Could not reach the server. Reload to try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm text-center" aria-live="polite">
      <h1 className="font-display text-3xl">
        {state.step === 'invalid' ? 'That didn’t work' : 'Sign in to OneRail'}
      </h1>

      {state.step === 'checking' && (
        <p className="mt-2 text-sm text-[var(--text-muted)]">Checking your link…</p>
      )}

      {state.step === 'ready' && (
        <>
          <p className="mt-2 break-words text-sm text-[var(--text-muted)]">
            You’re signing in as {state.email}.
          </p>
          {state.removesPassword && (
            <p className="mt-5 rounded-[var(--r-md)] border border-[var(--hairline-strong)] px-3.5 py-2.5 text-left text-sm text-[var(--text-muted)]">
              This is the first time this email is being confirmed, so the account’s old password
              will stop working and other devices will be signed out. Your saved listings stay.
              Next time, use an email link again.
            </p>
          )}
          <button
            type="button"
            onClick={signIn}
            disabled={isSubmitting}
            className="btn btn-primary mt-6 w-full"
          >
            {isSubmitting ? 'Working…' : 'Sign in'}
          </button>
        </>
      )}

      {state.step === 'invalid' && (
        <>
          <p role="alert" className="mt-2 text-sm text-[var(--text-muted)]">
            {state.message}
          </p>
          <SignInLink className="btn btn-secondary mt-6 w-full">
            Back to sign in
          </SignInLink>
        </>
      )}
    </div>
  );
}
