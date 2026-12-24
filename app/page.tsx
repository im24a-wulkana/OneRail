import Link from 'next/link';
import Navbar from '@/components/Navbar';
import MarketplaceFan from '@/components/MarketplaceFan';
import SearchBar from '@/components/SearchBar';
import SearchHistory from '@/components/SearchHistory';
import PopularSearches from '@/components/PopularSearches';
import { getSessionUser } from '@/lib/auth';
import { getPopularSearches } from '@/lib/popular';
import { LIVE_PLATFORM_COUNT, livePlatformSentence, spellNumber } from '@/lib/platforms';

export default async function Home() {
  // The sign-up pitch is only an invitation while there is no account to make.
  // Popular terms are fetched here rather than seeded from a hardcoded list, so
  // the first paint already shows the real ranking; the old placeholder always
  // put a curated term above the genuinely most-searched ones.
  const [user, popular] = await Promise.all([getSessionUser(), getPopularSearches()]);

  return (
    <>
      <Navbar />

      <main id="main" className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <section className="pb-14 pt-14 sm:pb-20 sm:pt-28">
          <h1 className="font-display max-w-[17ch] text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-7xl">
            Search every secondhand rail at once
          </h1>
          <div className="mt-8 max-w-3xl sm:mt-12">
            <SearchBar autoFocus />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <MarketplaceFan />
            <p className="max-w-2xl text-sm text-[var(--text-muted)]">
              {livePlatformSentence()}, side by side in US dollars
            </p>
          </div>
        </section>

        <div className="grid gap-x-16 gap-y-12 pb-20 md:grid-cols-2">
          <PopularSearches initial={popular.terms} />

          <div className="flex flex-col gap-12">
            <SearchHistory />

            <section>
              <h2 className="eyebrow">How it works</h2>
              <p className="mt-3 max-w-[52ch] text-[15px] text-[var(--text-muted)]">
                One search goes to all {spellNumber(LIVE_PLATFORM_COUNT)} marketplaces, and every
                price, size and condition comes back in the same format. When you find something, you
                buy it on the original listing. OneRail never sits between you and the seller.
              </p>
              {/* Nothing to offer someone who is already signed in. */}
              {!user && (
                <p className="mt-4 max-w-[52ch] text-[15px] text-[var(--text-muted)]">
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

        <footer className="border-t border-[var(--hairline)] py-6 text-[13px] text-[var(--text-faint)]">
          OneRail links to listings on third-party marketplaces. Prices and availability are set by
          the sellers.
        </footer>
      </main>
    </>
  );
}
