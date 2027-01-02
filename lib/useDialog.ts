'use client';

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]';

/** Open dialogs, innermost last. Only the top one reacts to the keyboard. */
const stack: symbol[] = [];

function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0,
  );
}

/**
 * Keyboard behaviour for a modal: moves focus in, keeps Tab inside, closes on
 * Escape, locks background scroll, and hands focus back when it closes. Focus
 * starts on the first control, or on the one marked `data-autofocus`.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  // Callers pass inline functions. Reading the latest one from a ref keeps a
  // parent re-render from restarting the effect and throwing focus around.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const root = ref.current;
    if (!open || !root) return;

    const id = Symbol('dialog');
    stack.push(id);
    const previous = document.activeElement as HTMLElement | null;
    (root.querySelector<HTMLElement>('[data-autofocus]') ?? focusable(root)[0])?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        // One press closes one layer, even if closing re-renders right away.
        e.stopImmediatePropagation();
        close.current();
      } else if (e.key === 'Tab') {
        const items = focusable(root);
        if (items.length === 0) return e.preventDefault();
        const active = document.activeElement as HTMLElement;
        const edge = e.shiftKey ? items[0] : items[items.length - 1];
        // Focus can also be nowhere, such as after a focused button is disabled.
        if (active === edge || !root.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      stack.splice(stack.indexOf(id), 1);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [ref, open]);
}
