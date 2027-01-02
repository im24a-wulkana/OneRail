import { Suspense } from 'react';
import Link from 'next/link';
import HomeRail, { HomeRailFallback } from '@/components/HomeRail';
import Navbar from '@/components/Navbar';
import MarketplaceFan from '@/components/MarketplaceFan';
import SearchBar from '@/components/SearchBar';
import SearchHistory from '@/components/SearchHistory';
import PopularSearches from '@/components/PopularSearches';
import { getSessionUser } from '@/lib/auth';
import { getPopularSearches } from '@/lib/popular';
import { LIVE_PLATFORM_COUNT, livePlatformSentence, spellNumber } from '@/lib/platforms';
import { railTerm } from '@/lib/rail';

export default async function Home() {
  // The sign-up pitch is only an invitation while there is no account to make.
  // Popular terms are fetched here rather than seeded from a hardcoded list, so
  // the first paint already shows the real ranking; the old placeholder always
  // put a curated term above the genuinely most-searched ones.
  const [user, popular] = await Promise.all([getSessionUser(), getPopularSearches()]);
  const term = railTerm(popular.terms);

  return (
    <>
      <Navbar />

      <main id="main">
        <section className="mx-auto max-w-[1400px] px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16">
          <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[64px]">
            Search every secondhand rail at once
          </h1>
          <div className="mt-8 flex flex-col gap-x-12 gap-y-6 lg:flex-row lg:items-center">
            <div className="w-full max-w-3xl">
              <SearchBar autoFocus />
            </div>
            <div className="flex flex-col gap-2">
              <MarketplaceFan />
              <p className="text-sm text-[var(--text-muted)]">
                {livePlatformSentence()}, side by side in US dollars
              </p>
            </div>
          </div>
        </section>

        {term && (
          <Suspense fallback={<HomeRailFallback />}>
            <HomeRail term={term} />
          </Suspense>
        )}

        <div className="mx-auto grid max-w-[1400px] gap-x-16 gap-y-12 px-4 pb-20 pt-16 sm:px-6 sm:pt-20 md:grid-cols-2">
          <PopularSearches initial={popular.terms} />

          <div className="flex flex-col gap-12">
            <SearchHistory />

            <section>
              <h2 className="eyebrow">How it works</h2>
              <p className="mt-3 max-w-[52ch] text-base text-[var(--text-muted)]">
                One search goes to all {spellNumber(LIVE_PLATFORM_COUNT)} marketplaces, and every
                price, size and condition comes back in the same format. When you find something, you
                buy it on the original listing. OneRail never sits between you and the seller.
              </p>
              {/* Nothing to offer someone who is already signed in. */}
              {!user && (
                <p className="mt-4 max-w-[52ch] text-base text-[var(--text-muted)]">
                  <Link
                    href="/register"
                    className="text-[var(--text)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text)]"
                  >
                    Create a free account
                  </Link>{' '}
                  to save listings and searches.
                </p>
              )}
            </section>
          </div>
        </div>

        <footer className="mx-auto max-w-[1400px] px-4 text-[13px] text-[var(--text-faint)] sm:px-6">
          <p className="border-t border-[var(--hairline)] py-6">
            OneRail links to listings on third-party marketplaces. Prices and availability are set
            by the sellers.
          </p>
        </footer>
      </main>
    </>
  );
}
