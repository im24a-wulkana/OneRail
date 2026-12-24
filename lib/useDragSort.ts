import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';

/**
 * Reorders list rows by dragging a handle. The held row lifts off the page and
 * leans slightly; the rows it passes slide out of its way. Arrow keys on the
 * handle do the same one step at a time.
 *
 * `move(id, step)` must update the order synchronously when called.
 */
export function useDragSort(move: (id: string, step: 1 | -1) => void) {
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });
  useEffect(() => () => stop.current?.(), []);

  const start = (id: string) => (e: PointerEvent<HTMLElement>) => {
    const row = e.currentTarget.closest('li');
    if (!row || e.button !== 0) return;
    e.preventDefault();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let from = e.clientY;

    const lift = (y: number, transition: string) => {
      row.style.transition = transition;
      row.style.transform = `translateY(${y}px)${calm ? '' : ' scale(1.02) rotate(-0.6deg)'}`;
    };
    Object.assign(row.style, {
      position: 'relative',
      zIndex: '5',
      background: 'var(--surface-raised)',
      boxShadow: 'var(--shadow-lg)',
      borderRadius: 'var(--r-md)',
    });
    lift(0, 'transform 0.15s ease');

    const onMove = (ev: globalThis.PointerEvent) => {
      let dy = ev.clientY - from;
      const step = dy > 0 ? 1 : -1;
      const other = (step === 1 ? row.nextElementSibling : row.previousElementSibling) as
        | HTMLElement
        | null;
      if (other && Math.abs(dy) > other.offsetHeight / 2) {
        const before = other.getBoundingClientRect().top;
        flushSync(() => latest.current(id, step));
        const shift = before - other.getBoundingClientRect().top;
        if (!calm) {
          other.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], {
            duration: 200,
            easing: 'ease-out',
          });
        }
        from += step * other.offsetHeight;
        dy = ev.clientY - from;
      }
      lift(dy, 'none');
    };

    const end = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      stop.current = null;
      row.style.transition = 'transform 0.2s ease-out, box-shadow 0.2s ease-out';
      row.style.transform = 'none';
      row.style.boxShadow = 'none';
      setTimeout(() => row.removeAttribute('style'), 200);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    stop.current = end;
  };

  const onKeyDown = (id: string) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const handle = e.currentTarget;
    flushSync(() => latest.current(id, e.key === 'ArrowDown' ? 1 : -1));
    // Moving the row in the page can drop focus from it.
    handle.focus();
  };

  return (id: string) => ({ onPointerDown: start(id), onKeyDown: onKeyDown(id) });
}
