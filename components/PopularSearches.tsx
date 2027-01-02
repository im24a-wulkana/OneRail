import Link from 'next/link';

/**
 * Most-searched terms on this site, ranked by `lib/popular.ts`.
 *
 * The ranking arrives already resolved from the server. It used to be seeded
 * with a hardcoded list and re-fetched on mount, which meant a curated term
 * rendered above the real leaders on every load before being swapped out.
 */
export default function PopularSearches({ initial }: { initial: string[] }) {
  if (initial.length === 0) return null;

  return (
    <section>
      <h2 className="eyebrow">Popular right now</h2>
      <ul className="mt-3">
        {initial.map((term) => (
          <li key={term} className="border-t border-[var(--hairline)]">
            <Link
              href={`/search?q=${encodeURIComponent(term)}`}
              className="flex min-h-11 items-center capitalize text-base text-[var(--text)] transition-colors hover:text-[var(--text-muted)]"
            >
              {term}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
