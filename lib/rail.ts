import { unstable_cache } from 'next/cache';
import { filterApparel } from './apparel';
import { LIVE_PLATFORM_IDS } from './platforms';
import { rankByRelevance } from './relevance';
import { searchAllPlatforms } from './scrapers';
import type { Item } from './types';

/** A rail with one or two things on it looks broken, so it is left out. */
const MIN_ITEMS = 3;

/**
 * The best match for one term from each marketplace, for the homepage rail,
 * topped up with the next best matches when a marketplace has none.
 * Cached for an hour, so home visits don't each run a search, and it calls the
 * scrapers directly so it never counts towards "Popular right now".
 */
const cachedRailItems = unstable_cache(
  async (term: string): Promise<Item[]> => {
    const { kept } = rankByRelevance(filterApparel(await searchAllPlatforms(term)).kept, term);
    const withPhoto = kept.filter((item) => item.image_url);
    const picks = LIVE_PLATFORM_IDS.flatMap(
      (id) => withPhoto.find((item) => item.platform === id) ?? [],
    );
    // A marketplace with no match, or one that is down, leaves no gap.
    const extra = withPhoto.filter((item) => !picks.includes(item));
    const items = [...picks, ...extra].slice(0, LIVE_PLATFORM_IDS.length);
    // Thrown, not returned: errors aren't cached, so the next visit tries again
    // instead of showing an empty rail for an hour.
    if (items.length < MIN_ITEMS) throw new Error(`Only ${items.length} listings for the rail`);
    return items;
  },
  ['home-rail'],
  { revalidate: 3600 },
);

const inFlight = new Map<string, Promise<Item[]>>();

/** Visitors who arrive before the cache is filled share one search. */
export function getRailItems(term: string): Promise<Item[]> {
  let pending = inFlight.get(term);
  if (!pending) {
    pending = cachedRailItems(term).finally(() => inFlight.delete(term));
    inFlight.set(term, pending);
  }
  return pending;
}

/** Prefers a term that names a garment over a bare brand like "Nike". */
export function railTerm(terms: string[]): string | undefined {
  return terms.find((term) => term.trim().includes(' ')) ?? terms[0];
}
