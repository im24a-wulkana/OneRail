'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import HoldButton from './HoldButton';
import { collapseRow } from '@/lib/collapseRow';
import {
  clearHistory,
  getHistorySnapshot,
  getHistoryServerSnapshot,
  removeSearch,
  subscribeHistory,
} from '@/lib/history';

interface SearchHistoryProps {
  /** How many recent searches to show. */
  limit?: number;
  className?: string;
}

export default function SearchHistory({ limit = 6, className = '' }: SearchHistoryProps) {
  // Read through the store so the list updates the moment a search is run,
  // including from another tab.
  const history = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getHistoryServerSnapshot,
  );

  if (history.length === 0) return null;

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="eyebrow">Recent searches</h2>
        <HoldButton
          onConfirm={clearHistory}
          className="-mr-2 rounded-[var(--r-sm)] px-2 py-1.5 text-[13px] text-[var(--text-faint)] transition-colors hover:text-[var(--text)]"
        >
          Hold to clear
        </HoldButton>
      </div>

      <ul className="mt-1.5">
        {history.slice(0, limit).map((record) => (
          <li key={record.query} className="group/row flex items-center">
            {/* The dismiss button sits beside the link rather than inside, so
                it never nests inside an anchor. */}
            <Link
              href={`/search?q=${encodeURIComponent(record.query)}`}
              className="min-w-0 flex-1 truncate py-2 text-[15px] text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              {record.query}
            </Link>
            <button
              type="button"
              onClick={async (e) => {
                await collapseRow(e.currentTarget.closest('li'));
                removeSearch(record.query);
              }}
              aria-label={`Remove ${record.query} from recent searches`}
              className="-mr-2.5 grid h-10 w-10 place-items-center text-[var(--text-faint)] transition-colors hover:text-[var(--text)]"
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
