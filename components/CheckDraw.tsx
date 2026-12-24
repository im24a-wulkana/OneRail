/** A tick that draws itself: the ring closes first, then the check. */
export default function CheckDraw({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <circle cx="12" cy="12" r="10" pathLength={1} className="draw" transform="rotate(-90 12 12)" />
      <path d="m8 12.4 2.7 2.7L16 9.6" pathLength={1} className="draw draw-late" />
    </svg>
  );
}
