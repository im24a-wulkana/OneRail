'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from './SessionProvider';
import { AlertTriangle } from 'lucide-react';
import GoogleButton from './GoogleButton';
import { withNext } from '@/lib/safeNext';

interface AuthFormProps {
  mode: 'login' | 'register';
  /** Shows "Continue with Google"; off until its keys are configured. */
  google?: boolean;
  googleFailed?: boolean;
  /** Offers a sign-in link by email; off until the email service is configured. */
  emailLink?: boolean;
  /** Set when a Google account is waiting for this account's password. */
  linkEmail?: string;
  /** Page to return to afterwards; already checked to be on this site. */
  next?: string | null;
}

export default function AuthForm({
  mode,
  google = false,
  googleFailed = false,
  emailLink = false,
  linkEmail,
  next,
}: AuthFormProps) {
  const isRegister = mode === 'register';

  const [email, setEmail] = useState(linkEmail ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    googleFailed ? 'Google sign-in didn’t work. Try again, or use your email and password.' : null,
  );
  const [sentTo, setSentTo] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const { refresh } = useSession();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isRegister) {
      if (password !== confirm) {
        setError('Those passwords don’t match.');
        return;
      }
      if (password.length < 8) {
        setError('Use at least 8 characters for your password.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error ?? 'Something went wrong. Try again.');
        return;
      }

      // Pull the new session into context before navigating, so the nav
      // renders the signed-in state immediately.
      await refresh();
      router.push(next ?? '/for-you');
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sendLink = async () => {
    // Only the email matters here, so the empty password must not block it.
    const field = formRef.current?.elements.namedItem('email') as HTMLInputElement | null;
    if (!field?.reportValidity()) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/email/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, next }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setSentTo(email.trim());
      else setError(data?.error ?? 'Something went wrong. Try again.');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sentTo) {
    return (
      <div role="status" className="w-full max-w-sm text-center">
        <h1 className="font-display text-3xl">Check your inbox</h1>
        <p className="mt-2 break-words text-sm text-[var(--text-muted)]">
          We sent a sign-in link to {sentTo}. It works once, for 15 minutes. If it isn’t there,
          look in your spam folder.
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="btn btn-secondary mt-6 w-full">
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          {isRegister
            ? 'Save listings and searches across every marketplace.'
            : 'Sign in to reach your saved listings.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--r-md)] border border-[var(--danger)] bg-[var(--danger-wash)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {linkEmail ? (
        <p
          role="status"
          className="mb-5 rounded-[var(--r-md)] border border-[var(--hairline-strong)] px-3.5 py-2.5 text-sm text-[var(--text-muted)]"
        >
          You already have an account for {linkEmail}. Enter its password once to connect Google
          {emailLink ? ', or use an email link.' : '.'}
        </p>
      ) : (
        google && (
          <>
            <GoogleButton next={next} />
            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-faint)]">
              <span className="h-px flex-1 bg-[var(--hairline)]" />
              or
              <span className="h-px flex-1 bg-[var(--hairline)]" />
            </div>
          </>
        )
      )}

      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          disabled={isSubmitting}
          required
        />

        <Field
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="••••••••"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          disabled={isSubmitting}
          required
          hint={isRegister ? 'At least 8 characters.' : undefined}
        />

        {isRegister && (
          <Field
            id="confirm"
            label="Confirm password"
            type="password"
            value={confirm}
            onChange={setConfirm}
            placeholder="••••••••"
            autoComplete="new-password"
            disabled={isSubmitting}
            required
          />
        )}

        <button type="submit" className="btn btn-primary mt-1 w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Working…' : isRegister ? 'Create account' : 'Sign in'}
        </button>

        {emailLink && (
          <button type="button" onClick={sendLink} className="btn btn-ghost w-full" disabled={isSubmitting}>
            Email me a sign-in link instead
          </button>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        {isRegister ? 'Already have an account? ' : 'New here? '}
        <Link
          href={withNext(isRegister ? '/login' : '/register', next)}
          className="font-medium text-[var(--accent)] hover:underline"
        >
          {isRegister ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}

function Field({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  required,
  hint,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-[var(--text)]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        required={required}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="field"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-[var(--text-faint)]">
          {hint}
        </p>
      )}
    </div>
  );
}
