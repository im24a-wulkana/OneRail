import { useId } from 'react';

const HEART =
  'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5';

/** A heart that fills from the bottom like liquid when a listing is saved. */
export default function LiquidHeart({ filled, size = 18 }: { filled: boolean; size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" data-filled={filled} aria-hidden="true">
      <clipPath id={id}>
        <path d={HEART} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <path
          className="liquid"
          fill="var(--danger)"
          d="M0 4q6-5 12 0t12 0t12 0t12 0V34H0z"
        />
      </g>
      <path
        d={HEART}
        stroke={filled ? 'var(--danger)' : 'currentColor'}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-[stroke] duration-300"
      />
    </svg>
  );
}
