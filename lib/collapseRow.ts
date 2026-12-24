/**
 * Folds a list row away so the rows below slide up instead of jumping.
 * Resolves when the row is gone. Call the returned function to bring the row
 * back if the delete then fails.
 */
export async function collapseRow(row: HTMLElement | null): Promise<() => void> {
  if (!row || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const style = getComputedStyle(row);
  const gap = parseFloat(getComputedStyle(row.parentElement ?? row).rowGap) || 0;
  const animation = row.animate(
    [
      { height: `${row.offsetHeight}px`, paddingBlock: style.paddingBlock, marginBottom: '0px', opacity: 1, background: 'var(--danger-wash)', overflow: 'hidden' },
      { opacity: 0.4, offset: 0.5, overflow: 'hidden' },
      { height: '0px', paddingBlock: '0px', marginBottom: `${-gap}px`, opacity: 0, overflow: 'hidden' },
    ],
    { duration: 280, easing: 'cubic-bezier(0.22, 0.68, 0.35, 1)', fill: 'forwards' },
  );
  await animation.finished.catch(() => {});
  return () => animation.cancel();
}
