'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import ImageSearch from './ImageSearch';
import SearchHistory from './SearchHistory';

interface SearchBarProps {
  /** Prefills the input, e.g. on the results page. */
  initialQuery?: string;
  size?: 'lg' | 'md';
  autoFocus?: boolean;
  /** Drops down recent searches while the box has focus. */
  showRecent?: boolean;
}

export default function SearchBar({
  initialQuery = '',
  size = 'lg',
  autoFocus = false,
  showRecent = false,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const large = size === 'lg';

  return (
    <form onSubmit={handleSubmit} role="search" className="group/search relative w-full">
      <div
        className={`flex items-center gap-1 border border-[var(--hairline-strong)] bg-[var(--surface)] transition-colors focus-within:border-[var(--text)] ${
          large ? 'rounded-[var(--r-lg)] p-2' : 'rounded-[var(--r-md)] p-1'
        }`}
      >
        <Search
          size={large ? 18 : 16}
          className="mx-2 shrink-0 text-[var(--text-faint)]"
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus={autoFocus}
          aria-label="Search secondhand listings"
          placeholder={large ? 'Carhartt Detroit jacket' : 'Search'}
          /* The wrapper renders the focus ring, so suppress the input's own. */
          className={`min-w-0 flex-1 bg-transparent text-[var(--text)] !outline-none placeholder:text-[var(--text-faint)] [&::-webkit-search-cancel-button]:hidden ${
            large ? 'py-2.5 text-base sm:text-lg' : 'py-1.5 text-base sm:text-sm'
          }`}
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="btn btn-ghost btn-icon !p-1.5"
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}

        <ImageSearch />

        <button type="submit" className={`btn btn-primary !rounded-[var(--r-sm)] ${large ? 'btn-lift !px-5 !py-2.5' : '!px-3 !py-1.5'}`}>
          Search
        </button>
      </div>

      {showRecent && (
        <div className="absolute inset-x-0 top-full z-10 mt-1.5 hidden rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--surface-raised)] shadow-[var(--shadow-md)] group-focus-within/search:block empty:!hidden">
          <SearchHistory className="px-4 py-3" />
        </div>
      )}
    </form>
  );
}
