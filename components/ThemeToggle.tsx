'use client';

import { useCallback, useSyncExternalStore, type MouseEvent } from 'react';
import { Moon, Sun } from 'lucide-react';
import { wipeTheme } from '@/lib/wipeTheme';

type Theme = 'light' | 'dark';

/**
 * The document element is the source of truth: ThemeScript stamps `data-theme`
 * before paint, and the toggle writes back to it. Reading it through
 * useSyncExternalStore keeps React in sync with that external state without
 * a setState-in-effect round trip.
 */
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener('change', onChange);
  };
}

function getSnapshot(): Theme {
  const stamped = document.documentElement.getAttribute('data-theme');
  if (stamped === 'dark' || stamped === 'light') return stamped;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// The server can't know the viewer's choice; render the default (dark) until hydration.
const getServerSnapshot = (): Theme => 'dark';

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    wipeTheme(event.currentTarget, () => {
      document.documentElement.setAttribute('data-theme', next);
      listeners.forEach((notify) => notify());
    });
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private mode / blocked storage — the toggle still works for this page view.
    }
  }, [theme]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === 'dark'}
      aria-label="Dark theme"
      onClick={toggle}
      className="btn btn-icon !p-2"
    >
      <span className="switch switch-quiet">
        <span className="switch-thumb">
          {theme === 'dark' ? <Moon size={10} strokeWidth={2.5} /> : <Sun size={10} strokeWidth={2.5} />}
        </span>
      </span>
    </button>
  );
}
