'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Menu, X } from 'lucide-react';
import HeaderSearch from './HeaderSearch';
import RingMark from './RingMark';
import SignInLink from './SignInLink';
import ThemeToggle from './ThemeToggle';
import { useSession } from './SessionProvider';

const LINKS = [
  { href: '/for-you', label: 'For you' },
  { href: '/saved-searches', label: 'Searches' },
  { href: '/favorites', label: 'Saved' },
];

const linkClass =
  'whitespace-nowrap rounded-[var(--r-sm)] py-3 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text)] aria-[current=page]:font-medium aria-[current=page]:text-[var(--text)] md:px-1.5 md:py-1.5 lg:px-2.5';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, signOut } = useSession();

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
    router.refresh();
  };

  // Browse links are always shown — the pages themselves explain what needs an
  // account. Only the account control waits for the session check, so the nav
  // never flashes "Sign in" at someone who is already signed in.
  const links = (
    <>
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname.startsWith(href) ? 'page' : undefined}
          className={linkClass}
        >
          {label}
        </Link>
      ))}
      {!isLoading &&
        (user ? (
          <button type="button" onClick={handleSignOut} className={`${linkClass} text-left`}>
            Sign out
          </button>
        ) : (
          <SignInLink className={linkClass}>Sign in</SignInLink>
        ))}
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--hairline)] bg-[var(--bg)]">
      <nav className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-2 gap-y-2 md:gap-x-3 lg:gap-x-8 px-4 py-2.5 sm:px-6 md:flex-nowrap">
        <Link href="/" className="flex items-center gap-2 text-lg font-medium tracking-[-0.01em] text-[var(--text)]">
          <RingMark className="h-[22px] w-[31px]" />
          OneRail
        </Link>

        {/* Pushes the phone controls to the right edge. */}
        <span className="flex-1 md:hidden" />

        <Suspense fallback={null}>
          <HeaderSearch />
        </Suspense>

        <div className="ml-auto hidden items-center gap-1 md:flex">
          {links}
          <ThemeToggle />
        </div>

        <div className="order-2 flex items-center md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="btn btn-ghost btn-icon -mr-2 !p-2"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div
          id="mobile-nav"
          className="flex flex-col items-stretch divide-y divide-[var(--hairline)] border-t border-[var(--hairline)] px-4 md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          {links}
        </div>
      )}
    </header>
  );
}
