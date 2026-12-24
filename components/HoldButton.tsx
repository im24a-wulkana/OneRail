'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';

const HOLD_MS = 900;

/**
 * Press and hold to confirm, for actions that can't be undone. Letting go early
 * cancels. Enter and Space can be held too, and a click from assistive tech,
 * which has no way to hold, confirms straight away.
 */
export default function HoldButton({
  onConfirm,
  className = '',
  children,
}: {
  onConfirm: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      cancel();
      onConfirm();
    }, HOLD_MS);
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const isPress = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ';

  return (
    <button
      type="button"
      data-holding={holding}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isPress(e)) return;
        e.preventDefault();
        start();
      }}
      onKeyUp={(e) => {
        if (!isPress(e)) return;
        e.preventDefault();
        cancel();
      }}
      onClick={(e: MouseEvent) => {
        if (e.detail === 0) onConfirm();
      }}
      className={`relative touch-manipulation select-none overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="hold-fill absolute inset-0 bg-[color-mix(in_srgb,var(--danger)_32%,transparent)]"
      />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
