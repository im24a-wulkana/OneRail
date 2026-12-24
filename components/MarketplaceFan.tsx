import Image from 'next/image';
import { LIVE_PLATFORM_IDS, PLATFORMS } from '@/lib/platforms';

/** The marketplaces as a stack of app icons that fans out under the pointer. */
export default function MarketplaceFan() {
  return (
    // Fixed width: room for the open fan, so the text beside it never moves.
    <ul className="group/fan -ml-0.5 flex w-56 pl-1" aria-label="Marketplaces searched">
      {LIVE_PLATFORM_IDS.map((id, i) => {
        const { label, home } = PLATFORMS[id];
        return (
          <li
            key={id}
            className="-ml-1 transition-[margin] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] group-focus-within/fan:ml-1 group-hover/fan:ml-1"
            style={{ zIndex: LIVE_PLATFORM_IDS.length - i, transitionDelay: `${i * 18}ms` }}
          >
            <a
              href={home}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="relative grid h-10 w-10 place-items-center rounded-[11px] border-2 border-[var(--bg)] bg-[var(--bg)] transition-transform duration-200 hover:-translate-y-1 hover:scale-110"
            >
              <Image
                src={`/marketplaces/${id}.png`}
                alt=""
                width={36}
                height={36}
                unoptimized
                className="rounded-[9px]"
              />
              {/* Keeps black and white icons visible on a matching page. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-[9px] ring-1 ring-inset ring-[color-mix(in_srgb,var(--text)_22%,transparent)]"
              />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
