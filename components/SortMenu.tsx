'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/** Sort picker whose menu grows out of the button that opened it. */
export default function SortMenu<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const focusItem = (index: number) => {
    const items = menu.current?.querySelectorAll<HTMLElement>('[role=menuitemradio]');
    if (items?.length) items[(index + items.length) % items.length].focus();
  };

  const show = () => {
    setOpen(true);
    // The menu can't take focus until it has become visible.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => focusItem(options.findIndex((o) => o.value === value))),
    );
  };

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        show();
      }
      return;
    }
    const items = [...(menu.current?.querySelectorAll('[role=menuitemradio]') ?? [])];
    const at = items.indexOf(document.activeElement as Element);
    const moves: Record<string, () => void> = {
      ArrowDown: () => focusItem(at + 1),
      ArrowUp: () => focusItem(at - 1),
      Home: () => focusItem(0),
      End: () => focusItem(-1),
      Escape: close,
    };
    if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]();
    }
  };

  return (
    <div
      className="relative ml-auto"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? close() : show())}
        className="btn btn-ghost !pr-0 !text-[var(--text)] hover:!bg-transparent"
      >
        <span className="sr-only">Sort by </span>
        {options.find((o) => o.value === value)?.label}
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label="Sort results"
        data-open={open}
        className="menu absolute right-0 top-full z-30 w-56 origin-top-right rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--surface-raised)] p-1 shadow-[var(--shadow-md)]"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="menuitemradio"
            aria-checked={option.value === value}
            tabIndex={-1}
            onClick={() => {
              onChange(option.value);
              close();
            }}
            className="flex min-h-11 w-full items-center justify-between rounded-[var(--r-sm)] px-3 text-left text-sm transition-colors hover:bg-[var(--accent-wash)] focus:bg-[var(--accent-wash)] md:min-h-9"
          >
            {option.label}
            {option.value === value && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
