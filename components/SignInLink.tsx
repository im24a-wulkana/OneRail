'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { safeNext, withNext } from '@/lib/safeNext';
import { rememberForSignIn } from '@/lib/signInReturn';
import type { Item } from '@/lib/types';

interface SignInLinkProps {
  to?: '/login' | '/register';
  /** A listing to save once signed in. */
  saveItem?: Item | null;
  className?: string;
  title?: string;
  children: ReactNode;
}

/** A link to sign in or sign up that comes back to the current page afterwards. */
export default function SignInLink(props: SignInLinkProps) {
  const { to = '/login', className, title, children } = props;
  return (
    // Reading the query needs a boundary on prerendered pages.
    <Suspense
      fallback={
        <Link href={to} className={className} title={title}>
          {children}
        </Link>
      }
    >
      <ReturningLink {...props} />
    </Suspense>
  );
}

function ReturningLink({ to = '/login', saveItem, className, title, children }: SignInLinkProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  // On the sign-in pages themselves, pass along where they already lead. The
  // homepage isn't worth returning to, so that keeps the normal destination.
  const here = pathname === '/' ? null : safeNext(query ? `${pathname}?${query}` : pathname);
  const next = here ?? safeNext(params.get('next'));

  return (
    <Link
      href={withNext(to, next)}
      className={className}
      title={title}
      onClick={() => {
        if (here) rememberForSignIn(saveItem);
      }}
    >
      {children}
    </Link>
  );
}
