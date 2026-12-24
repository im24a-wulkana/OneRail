/** A number whose digits roll to each new value. Screen readers get plain text. */
export default function Odometer({ value }: { value: number }) {
  const chars = [...value.toLocaleString('en-US')];
  return (
    <>
      <span className="sr-only">{value.toLocaleString('en-US')}</span>
      <span aria-hidden="true" className="tnum select-none">
        {chars.map((char, i) => {
          // Keyed from the right, so the ones column stays the ones column.
          const key = chars.length - i;
          return /\d/.test(char) ? (
            <span key={key} className="odometer-digit">
              <span
                className="odometer-strip"
                style={{ '--digit': char } as React.CSSProperties}
              >
                {'0123456789'.split('').map((d) => (
                  <span key={d} className="block h-[1lh]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          ) : (
            <span key={key}>{char}</span>
          );
        })}
      </span>
    </>
  );
}
