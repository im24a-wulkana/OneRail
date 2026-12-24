/**
 * An ink blot as a clip-path polygon: a wobbly edge plus loose droplets, each
 * joined to the blot by a line of zero width. The shape has the same points at
 * any size, so the browser can animate straight from one size to another.
 */
function inkBlot(x: number, y: number, radius: number): string {
  const points: string[] = [];
  const add = (px: number, py: number) => points.push(`${px.toFixed(1)}px ${py.toFixed(1)}px`);
  const steps = 240;

  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const edge = radius * (1 + 0.09 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11 + 2));
    const ex = x + Math.cos(a) * edge;
    const ey = y + Math.sin(a) * edge;
    add(ex, ey);

    if (i % 20 === 0) {
      const reach = radius * (1.2 + 0.12 * ((i / 20) % 3));
      const size = radius * (0.03 + 0.018 * ((i / 20) % 4));
      const cx = x + Math.cos(a) * reach;
      const cy = y + Math.sin(a) * reach;
      for (let j = 0; j <= 28; j++) {
        const b = a + Math.PI + (j / 28) * Math.PI * 2;
        add(cx + Math.cos(b) * size, cy + Math.sin(b) * size);
      }
      add(ex, ey);
    }
  }
  return `polygon(${points.join(',')})`;
}

/**
 * Switches theme with the new palette spreading out from the toggle like ink.
 * Browsers without view transitions, and people who prefer reduced motion,
 * get a plain switch.
 */
export function wipeTheme(origin: HTMLElement, apply: () => void) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('startViewTransition' in document) || reduced) {
    apply();
    return;
  }

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // The wobble dips to 85% of the radius, so overshoot to still cover the corners.
  const radius =
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.2;

  document
    .startViewTransition(apply)
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [inkBlot(x, y, 0), inkBlot(x, y, radius)] },
        {
          duration: 620,
          easing: 'cubic-bezier(0.5, 0, 0.6, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    // A second click skips the first wipe. The theme has still changed.
    .catch(() => {});
}
