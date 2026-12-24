'use client';

/** A labelled on/off row. */
export default function Switch({
  checked,
  onChange,
  count,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex min-h-11 w-full items-center gap-2.5 text-left text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text)] md:min-h-8"
    >
      <span className="switch">
        <span className="switch-thumb" />
      </span>
      <span className="flex-1">{children}</span>
      {count !== undefined && (
        <span className="tnum text-[13px] text-[var(--text-faint)]">{count}</span>
      )}
    </button>
  );
}
