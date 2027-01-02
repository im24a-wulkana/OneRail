'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Search } from 'lucide-react';
import SearchBar from './SearchBar';

/** Pages with their own large search box, or where searching is beside the point. */
const HIDDEN_ON = ['/', '/login', '/login/email', '/register'];

/**
 * The search box in the site header. On results it is always open and shows the
 * current query; elsewhere it waits as a magnifier that expands when needed.
 */
export default function HeaderSearch() {
  const pathname = usePathname();
  const query = useSearchParams().get('q') ?? '';
  const [open, setOpen] = useState(false);

  if (HIDDEN_ON.includes(pathname) || (pathname === '/search' && !query)) return null;

  if (!query && !open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open search"
        className="btn btn-icon order-1 !rounded-full bg-[var(--bg-subtle)] !p-2.5 text-[var(--text-muted)] hover:text-[var(--text)] md:order-none"
      >
        <Search size={16} />
      </button>
    );
  }

  return (
    <div
      className={`order-last w-full md:order-none md:min-w-0 md:max-w-xl md:flex-1 ${query ? '' : 'search-expand'}`}
      onBlur={(e) => {
        // The photo window lives in here and must not be folded away with it.
        // Nor does focus really leave when the system's file picker opens.
        if (e.currentTarget.querySelector('[role=dialog]') || !document.hasFocus()) return;
        // Folds away again when left empty.
        const typed = e.currentTarget.querySelector('input')?.value;
        if (!query && !typed && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.currentTarget.querySelector('[role=dialog]')) setOpen(false);
      }}
    >
      {/* Keyed on the query so the input follows the URL when it changes
          without typing — a recent-search link, or Back/Forward. */}
      <SearchBar key={query} initialQuery={query} size="md" autoFocus={!query} showRecent />
    </div>
  );
}
