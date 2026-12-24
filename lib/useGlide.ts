import { useLayoutEffect, useRef } from 'react';

/**
 * Slides one marker between tabs. The leading edge moves faster than the
 * trailing one, so the marker stretches towards the new tab and settles.
 * Mark the selected tab with data-glide-active="true".
 */
export function useGlide<C extends HTMLElement>(active: string) {
  const container = useRef<C>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = container.current;
    const bar = marker.current;
    if (!box || !bar) return;

    const place = (animate: boolean) => {
      const tab = box.querySelector<HTMLElement>('[data-glide-active="true"]');
      if (!tab) return;
      const wasPlaced = bar.style.left !== '';
      const right = tab.offsetLeft > (parseFloat(bar.style.left) || 0);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      bar.style.transition =
        animate && wasPlaced && !reduced
          ? `left ${right ? 320 : 180}ms ease-out, right ${right ? 180 : 320}ms ease-out, top 220ms ease-out`
          : 'none';
      bar.style.left = `${tab.offsetLeft}px`;
      bar.style.right = `${box.clientWidth - tab.offsetLeft - tab.offsetWidth}px`;
      bar.style.top = `${tab.offsetTop}px`;
      bar.style.height = `${tab.offsetHeight}px`;
    };

    place(true);

    // Fonts loading, wrapping or a count badge can move tabs. The observer
    // always reports once on start, which would cut the slide short.
    let first = true;
    const observer = new ResizeObserver(() => {
      if (!first) place(false);
      first = false;
    });
    observer.observe(box);
    for (const tab of box.querySelectorAll('button')) observer.observe(tab);
    return () => observer.disconnect();
  }, [active]);

  return { container, marker };
}
