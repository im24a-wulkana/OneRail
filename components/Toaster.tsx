'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { dismissToast, getServerToasts, getToasts, subscribeToasts } from '@/lib/toast';

const SHOW_MS = 4500;
const HEIGHT = 48;

/** Confirmations stacked like cards; pointing at the stack spreads it out. */
export default function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);
  const [open, setOpen] = useState(false);

  const newest = toasts.at(-1)?.id;
  const oldest = toasts.find((t) => !t.leaving)?.id;

  // One leaves at a time, and none while someone is reading them.
  useEffect(() => {
    if (open || oldest === undefined) return;
    const timer = setTimeout(() => dismissToast(oldest), SHOW_MS);
    return () => clearTimeout(timer);
  }, [open, oldest, newest]);

  return (
    <div
      role="status"
      className={`fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-sm sm:left-auto sm:right-6 sm:mx-0 sm:w-80 ${
        toasts.length ? '' : 'pointer-events-none'
      }`}
      style={{ height: toasts.length ? (open ? toasts.length * (HEIGHT + 8) : HEIGHT) : 0 }}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {toasts.map((t, i) => {
        const depth = toasts.length - 1 - i;
        const y = open ? -depth * (HEIGHT + 8) : -depth * 9;
        const scale = open ? 1 : 1 - depth * 0.05;
        return (
          <div
            key={t.id}
            style={{
              height: HEIGHT,
              transform: t.leaving ? `translateY(${y + 16}px) scale(0.96)` : `translateY(${y}px) scale(${scale})`,
              opacity: t.leaving ? 0 : 1,
            }}
            className="absolute inset-x-0 bottom-0 flex items-center gap-1 rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--surface-raised)] pl-4 pr-1 text-sm shadow-[var(--shadow-md)] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1)] starting:!translate-y-6 starting:!opacity-0"
          >
            <span className="min-w-0 flex-1 truncate">{t.title}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.run();
                  dismissToast(t.id);
                }}
                className="rounded-[var(--r-sm)] px-2.5 py-2 font-medium underline-offset-4 hover:underline"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
              className="grid h-10 w-9 place-items-center text-[var(--text-faint)] transition-colors hover:text-[var(--text)]"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
