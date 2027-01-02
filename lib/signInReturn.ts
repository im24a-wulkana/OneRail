'use client';

import type { SortKey } from './filters';
import type { Filters, Item } from './types';

/**
 * What to pick up again after signing in: the refinements on a search, and the
 * listing someone tried to save. The page itself travels in `?next=`.
 *
 * Kept in localStorage, not sessionStorage, because an emailed sign-in link
 * opens in a new tab.
 */
type SearchView = { query: string; filters: Filters; sortBy: SortKey };

const VIEW_KEY = 'onerail:return-view';
const SAVE_KEY = 'onerail:return-save';
/** Long enough for an emailed link, short enough not to surprise anyone later. */
const KEEP_MS = 30 * 60 * 1000;

let currentView: SearchView | null = null;

/** The search on screen right now, so any sign-in link can remember it. */
export function setCurrentView(view: SearchView | null) {
  currentView = view;
}

function put(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify({ value, at: Date.now() }));
  } catch {
    // Blocked storage: signing in still returns to the right page.
  }
}

/** Reads a value once; it is gone afterwards. */
function take<T>(key: string): T | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null');
    localStorage.removeItem(key);
    return stored && Date.now() - stored.at < KEEP_MS ? (stored.value as T) : null;
  } catch {
    return null;
  }
}

/** Called when leaving to sign in, with the listing that prompted it, if any. */
export function rememberForSignIn(item?: Item | null) {
  if (currentView) put(VIEW_KEY, currentView);
  if (item) put(SAVE_KEY, item);
  // An earlier, abandoned attempt must not save something else.
  else take(SAVE_KEY);
}

export function takeSearchView(query: string): SearchView | null {
  const view = take<SearchView>(VIEW_KEY);
  return view?.query === query ? view : null;
}

export const takePendingSave = () => take<Item>(SAVE_KEY);
