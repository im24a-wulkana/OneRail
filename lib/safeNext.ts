const BASE = 'http://onerail.invalid';
/** Travels in a cookie during Google sign-in, so it has to stay small. */
const MAX_LENGTH = 1000;

/**
 * The page to return to after signing in, or null when it isn't a page of this
 * site. Anyone can write a `?next=` link, so it must never lead elsewhere.
 */
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > MAX_LENGTH) return null;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  const path = url.pathname + url.search;
  // Checked after parsing: browsers read "/\evil.com" and "/.//evil.com" as hosts.
  if (url.origin !== BASE || path.startsWith('//')) return null;
  if (/^\/(login|register|api)(\/|$)/.test(url.pathname)) return null;
  return path;
}

/** Adds the return page to a sign-in address. */
export function withNext(path: string, next: string | null | undefined): string {
  if (!next) return path;
  return `${path}${path.includes('?') ? '&' : '?'}next=${encodeURIComponent(next)}`;
}
