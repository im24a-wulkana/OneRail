/** The ring on a rail, drawn to sit on the page background. */
export default function RingMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="8 96 496 352" fill="none" aria-hidden="true" className={className}>
      <path d="M8 208H504" stroke="currentColor" strokeWidth="36" />
      <circle cx="256" cy="272" r="144" stroke="var(--bg)" strokeWidth="128" />
      <circle cx="256" cy="272" r="144" stroke="currentColor" strokeWidth="64" />
      <path d="M72 208H256" stroke="var(--bg)" strokeWidth="96" />
      <path d="M8 208H257" stroke="currentColor" strokeWidth="36" />
    </svg>
  );
}
