import { PLATFORMS } from '../platforms';
import type { Item, Platform } from '../types';
import { scrapeEbay } from './ebay';
import { scrapeGrailed } from './grailed';
import { scrapeVinted } from './vinted';
import { scrapeDepop } from './depop';
import { scrapePoshmark } from './poshmark';
import { scrapeFacebook } from './facebook';
import { scrapeVestiaire } from './vestiaire';
import { scrapeMercari } from './mercari';

const PLATFORM_TIMEOUT = 8000;

/**
 * Each scraper returns its listings, throws when its marketplace can't be
 * reached, or returns null when it is switched off on this deployment. An empty
 * list therefore always means "answered, and had nothing".
 */
const SCRAPERS: Record<Platform, (query: string) => Promise<Item[] | null>> = {
  ebay: scrapeEbay,
  grailed: scrapeGrailed,
  vinted: scrapeVinted,
  depop: scrapeDepop,
  poshmark: scrapePoshmark,
  facebook: scrapeFacebook,
  vestiaire: scrapeVestiaire,
  mercari: scrapeMercari,
};

/** Thrown when not one marketplace answered, which is not the same as no results. */
export class MarketplacesUnreachableError extends Error {
  constructor() {
    super('No marketplace could be reached');
    this.name = 'MarketplacesUnreachableError';
  }
}

export type SearchOutcome = {
  items: Item[];
  /** Marketplaces that failed or timed out, so their listings are missing. */
  unreachable: Platform[];
};

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Searches every live marketplace and reports which ones didn't answer. */
export async function searchMarketplaces(query: string): Promise<SearchOutcome> {
  const ids = (Object.keys(SCRAPERS) as Platform[]).filter((id) => PLATFORMS[id].live);
  const results = await Promise.allSettled(
    ids.map((id) => withTimeout(SCRAPERS[id](query), PLATFORM_TIMEOUT)),
  );

  const allItems: Item[] = [];
  const unreachable: Platform[] = [];
  let answered = 0;

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      unreachable.push(ids[i]);
    } else if (result.value) {
      answered += 1;
      allItems.push(...result.value);
    }
  });

  if (answered === 0 && unreachable.length > 0) throw new MarketplacesUnreachableError();

  // Deduplicate by external_url
  const seen = new Set<string>();
  const items = allItems.filter((item) => {
    if (seen.has(item.external_url)) return false;
    seen.add(item.external_url);
    return true;
  });

  return { items, unreachable };
}

/** Just the listings. Throws when no marketplace could be reached. */
export async function searchAllPlatforms(query: string): Promise<Item[]> {
  return (await searchMarketplaces(query)).items;
}
