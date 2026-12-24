'use client';

import { useEffect, useRef, useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import CheckDraw from './CheckDraw';
import { toast } from '@/lib/toast';
import type { Item } from '@/lib/types';
import { shareUrl } from '@/lib/share';

/**
 * Copies a link to this listing on OneRail, so it can be sent to someone who
 * never ran the search. The listing travels inside the link itself — see
 * `lib/share.ts` for why.
 */
export default function ShareButton({ item }: { item: Item }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const flash = (next: 'copied' | 'failed') => {
    setState(next);
    toast(next === 'copied' ? 'Link copied' : 'Press Ctrl/⌘ + C to copy');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2200);
  };

  const copy = async () => {
    const url = shareUrl(item, window.location.origin);
    try {
      await navigator.clipboard.writeText(url);
      flash('copied');
    } catch {
      // Clipboard access needs a secure context and can be refused outright.
      // Selecting the text lets the reader copy it by hand instead of failing.
      const field = document.createElement('textarea');
      field.value = url;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand?.('copy');
      document.body.removeChild(field);
      flash(ok ? 'copied' : 'failed');
    }
  };

  return (
      <button
        type="button"
        onClick={copy}
        className="btn btn-ghost btn-icon !p-2"
        aria-label="Copy a link to this listing on OneRail"
        title={
          state === 'copied'
            ? 'Link copied'
            : state === 'failed'
              ? 'Press Ctrl/⌘ + C to copy'
              : 'Copy link to this listing'
        }
      >
        {state === 'copied' ? (
          <CheckDraw size={17} className="text-[var(--ok)]" />
        ) : (
          <LinkIcon size={17} />
        )}
      </button>
  );
}
