'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Heart } from 'lucide-react';
import type { Item, Filters, Platform } from '@/lib/types';
import Odometer from '@/components/Odometer';
import FilterPanel, { Section, countActiveFilters } from '@/components/FilterPanel';
import ResultsGrid, { applyFilters, type SortKey } from '@/components/ResultsGrid';
import SortMenu from '@/components/SortMenu';
import Switch from '@/components/Switch';
import SearchBar from '@/components/SearchBar';
import SearchHistory from '@/components/SearchHistory';
import SaveSearchButton from '@/components/SaveSearchButton';
import ListingDetail from '@/components/ListingDetail';
import SignInLink from '@/components/SignInLink';
import { LIVE_PLATFORM_COUNT, spellNumber } from '@/lib/platforms';
import { recordSearch } from '@/lib/history';
import { setCurrentView, takeSearchView } from '@/lib/signInReturn';
import { useDialog } from '@/lib/useDialog';
import { useFavorites } from '@/lib/useFavorites';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest first' },
];

export default function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') ?? '';

  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(query));
  const [filters, setFilters] = useState<Filters>({});
  const [sortBy, setSortBy] = useState<SortKey>('relevance');
  const [error, setError] = useState<string | null>(null);
  // Number of loosely-matching listings the relevance filter removed.
  const [filteredOut, setFilteredOut] = useState(0);
  const [strict, setStrict] = useState(true);
  const [apparelOnly, setApparelOnly] = useState(true);
  const [nonApparelFiltered, setNonApparelFiltered] = useState(0);
  const [openItem, setOpenItem] = useState<Item | null>(null);
  const [unreachable, setUnreachable] = useState<Platform[]>([]);
  const [attempt, setAttempt] = useState(0);

  // Reset refinements when the search term changes. Adjusting state during
  // render (rather than in an effect) avoids a second render pass showing the
  // previous query's filters. See react.dev "You Might Not Need an Effect".
  const [lastQuery, setLastQuery] = useState(query);
  if (lastQuery !== query) {
    setLastQuery(query);
    setFilters({});
    setSortBy('relevance');
    setFilteredOut(0);
    setNonApparelFiltered(0);
    // Clearing the query has no fetch to run, so settle the list here.
    if (!query) {
      setItems([]);
      setError(null);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  }

  useEffect(() => {
    if (!query) return;

    // Abort the in-flight request if the query changes mid-fetch, so a slow
    // earlier response can't overwrite a newer one.
    const controller = new AbortController();

    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, strict, apparelOnly }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Search failed (${response.status})`);
        const data = await response.json();
        const results: Item[] = Array.isArray(data.data) ? data.data : [];
        setItems(results);
        setUnreachable(Array.isArray(data.unreachable) ? data.unreachable : []);
        // Back from signing in: put the filters and sorting back as they were.
        const view = takeSearchView(query);
        if (view) {
          setFilters(view.filters);
          setSortBy(view.sortBy);
        }
        setFilteredOut(typeof data.filtered === 'number' ? data.filtered : 0);
        setNonApparelFiltered(
          typeof data.nonApparelFiltered === 'number' ? data.nonApparelFiltered : 0,
        );
        // Only remember searches that actually found something, so typos and
        // dead ends don't pollute the For You feed.
        if (results.length > 0) recordSearch(query);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError("We couldn't reach the marketplaces just now. Try again in a moment.");
        setItems([]);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();

    return () => controller.abort();
  }, [query, strict, apparelOnly, attempt]);

  useEffect(() => {
    setCurrentView(query ? { query, filters, sortBy } : null);
    return () => setCurrentView(null);
  }, [query, filters, sortBy]);

  const counts = useMemo(() => {
    const acc: Partial<Record<Platform, number>> = {};
    for (const item of items) acc[item.platform] = (acc[item.platform] ?? 0) + 1;
    return acc;
  }, [items]);

  const visibleCount = useMemo(
    () => applyFilters(items, filters, sortBy).length,
    [items, filters, sortBy],
  );

  const { favorites, toggleFavorite, itemAwaitingAuth, dismissAuthPrompt } = useFavorites();
  const promptRef = useRef<HTMLDivElement>(null);
  useDialog(promptRef, itemAwaitingAuth !== null, dismissAuthPrompt);

  const activeFilters = countActiveFilters(filters);

  if (!query) {
    return (
      <main id="main" className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-24">
        <h1 className="font-display text-3xl">What are you looking for?</h1>
        <div className="mt-6">
          <SearchBar autoFocus />
        </div>
        <SearchHistory className="mt-10" />
      </main>
    );
  }

  return (
    <main id="main" className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-6">
        <div className="min-w-0">
          <h1 className="font-display text-2xl [overflow-wrap:anywhere] sm:text-[28px]">
            {query}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]" aria-live="polite">
            {isLoading ? (
              `Searching ${spellNumber(LIVE_PLATFORM_COUNT)} marketplaces…`
            ) : error ? null : (
              <span className="tnum">
                <Odometer value={visibleCount} />
                {activeFilters > 0 && items.length !== visibleCount
                  ? ` of ${items.length.toLocaleString('en-US')} listings`
                  : visibleCount === 1
                    ? ' listing'
                    : ' listings'}
              </span>
            )}
          </p>
        </div>

        {/* Saving now would record an empty baseline and later call everything new. */}
        {!error && (
          <div className="-ml-4 flex w-[calc(100%+1rem)] items-center justify-between gap-1 sm:ml-0 sm:w-auto">
            <SaveSearchButton query={query} filters={filters} items={items} />
            <SortMenu value={sortBy} options={SORT_OPTIONS} onChange={setSortBy} />
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-[var(--r-md)] border border-[var(--danger)] bg-[var(--danger-wash)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="shrink-0 font-medium underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      {/* After a failed search there is nothing to filter, and an empty grid
          would claim there are no listings. */}
      {!error && (
        <div className="flex flex-col gap-5 md:flex-row md:gap-8">
          <FilterPanel filters={filters} onFiltersChange={setFilters} counts={counts}>
            {(nonApparelFiltered > 0 || !apparelOnly || filteredOut > 0 || !strict) && (
              <Section title="Hide from results">
                {(nonApparelFiltered > 0 || !apparelOnly) && (
                  <Switch
                    checked={apparelOnly}
                    onChange={() => setApparelOnly((v) => !v)}
                    count={apparelOnly ? nonApparelFiltered : undefined}
                  >
                    Not clothing
                  </Switch>
                )}
                {(filteredOut > 0 || !strict) && (
                  <Switch
                    checked={strict}
                    onChange={() => setStrict((v) => !v)}
                    count={strict ? filteredOut : undefined}
                  >
                    Loose matches
                  </Switch>
                )}
              </Section>
            )}
          </FilterPanel>

          <div className="min-w-0 flex-1">
            <ResultsGrid
              items={items}
              filters={filters}
              sortBy={sortBy}
              isLoading={isLoading}
              favorites={favorites}
              onFavoriteToggle={toggleFavorite}
              onClearFilters={() => setFilters({})}
              onOpen={setOpenItem}
              unreachable={unreachable}
            />
          </div>
        </div>
      )}

      {itemAwaitingAuth && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={dismissAuthPrompt}
            aria-hidden="true"
          />
          <div
            ref={promptRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-prompt-title"
            className="relative w-full max-w-sm rounded-t-[var(--r-lg)] border border-[var(--hairline)] bg-[var(--bg)] p-6 text-center shadow-[var(--shadow-lg)] sm:rounded-[var(--r-lg)]"
          >
            <Heart size={26} className="mx-auto text-[var(--accent)]" strokeWidth={1.5} />
            <h2 id="save-prompt-title" className="mt-3 font-display text-xl">
              Sign in to save listings
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Create a free account to keep listings from every marketplace in one place.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <SignInLink to="/register" saveItem={itemAwaitingAuth} className="btn btn-primary flex-1">
                Create account
              </SignInLink>
              <SignInLink saveItem={itemAwaitingAuth} className="btn btn-secondary flex-1">
                Sign in
              </SignInLink>
            </div>
            <button
              type="button"
              onClick={dismissAuthPrompt}
              className="btn btn-ghost mt-2 w-full text-sm"
            >
              Not now
            </button>
          </div>
        </div>
      )}

      <ListingDetail
        item={openItem}
        onClose={() => setOpenItem(null)}
        isFavorite={openItem ? (favorites[openItem.id] ?? false) : false}
        onFavoriteToggle={toggleFavorite}
      />
    </main>
  );
}
