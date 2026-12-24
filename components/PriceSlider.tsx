'use client';

import { useRef } from 'react';

const span = (from: number, to: number, step: number) =>
  Array.from({ length: (to - from) / step }, (_, i) => from + i * step);

/** Finer steps where most listings are; the last stop means "no limit". */
const STOPS = [
  ...span(0, 100, 5),
  ...span(100, 200, 10),
  ...span(200, 500, 25),
  ...span(500, 1000, 50),
  ...span(1000, 2000, 100),
  2000,
];
const LAST = STOPS.length - 1;

const indexOf = (price: number) => {
  const i = STOPS.findIndex((s) => s >= price);
  return i === -1 ? LAST : i;
};

interface PriceSliderProps {
  min?: number;
  max?: number;
  onChange: (min: number | undefined, max: number | undefined) => void;
}

/** Two-thumb price range. The label leans into the drag, further the faster it moves. */
export default function PriceSlider({ min, max, onChange }: PriceSliderProps) {
  const low = min === undefined ? 0 : indexOf(min);
  const high = max === undefined ? LAST : indexOf(max);

  return (
    <div className="relative mx-0.5 mb-3 h-5">
      <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-[var(--hairline-strong)]" />
      <div
        className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-[var(--accent)]"
        style={{ left: `${(low / LAST) * 100}%`, right: `${100 - (high / LAST) * 100}%` }}
      />
      <Thumb
        label="Minimum price"
        index={low}
        // Both thumbs at the far end would trap the lower one underneath.
        raised={low > LAST / 2}
        onMove={(i) => {
          const next = Math.min(i, high);
          onChange(next === 0 ? undefined : STOPS[next], max);
        }}
      />
      <Thumb
        label="Maximum price"
        index={high}
        onMove={(i) => {
          const next = Math.max(i, low);
          onChange(min, next === LAST ? undefined : STOPS[next]);
        }}
      />
    </div>
  );
}

function Thumb({
  label,
  index,
  raised = false,
  onMove,
}: {
  label: string;
  index: number;
  raised?: boolean;
  onMove: (index: number) => void;
}) {
  const tip = useRef<HTMLSpanElement>(null);
  const last = useRef({ index, at: 0 });
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lean = (next: number, now: number) => {
    const elapsed = Math.max(now - last.current.at, 8);
    const speed = ((next - last.current.index) / elapsed) * 1000; // stops per second
    last.current = { index: next, at: now };
    const tilt = Math.max(-28, Math.min(28, -speed * 0.35));
    tip.current?.style.setProperty('--tilt', `${tilt}deg`);
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => tip.current?.style.setProperty('--tilt', '0deg'), 90);
  };

  const text = index === LAST ? `$${STOPS[LAST]}+` : `$${STOPS[index]}`;

  return (
    <>
      <input
        type="range"
        min={0}
        max={LAST}
        value={index}
        aria-label={`${label} slider`}
        aria-valuetext={text}
        onChange={(e) => {
          const next = Number(e.target.value);
          lean(next, e.timeStamp);
          onMove(next);
        }}
        className={`range ${raised ? 'z-10' : ''}`}
      />
      <span
        ref={tip}
        aria-hidden="true"
        // The thumb is 16px wide, so its centre runs from 8px to 100% - 8px.
        style={{ left: `calc(8px + (100% - 16px) * ${index / LAST})` }}
        className="range-tip tnum pointer-events-none absolute bottom-full z-20 mb-1 rounded-[var(--r-sm)] bg-[var(--accent)] px-2 py-1 text-xs font-medium text-[var(--accent-contrast)]"
      >
        {text}
      </span>
    </>
  );
}
