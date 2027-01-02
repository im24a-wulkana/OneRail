import Image from 'next/image';
import Link from 'next/link';
import { PLATFORMS, formatPrice } from '@/lib/platforms';
import { getRailItems } from '@/lib/rail';
import type { Item } from '@/lib/types';

/** Clothes of different lengths, hung at the same height. */
const LENGTHS = ['aspect-[4/5]', 'aspect-[3/4]', 'aspect-square', 'aspect-[4/5]', 'aspect-[5/6]'];

function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mt-4">
      <span aria-hidden="true" className="absolute inset-x-0 top-3 h-1.5 bg-[var(--rail)]" />
      <div className="swipe-row relative overflow-x-auto">
        <ul className="mx-auto flex w-max items-start gap-4 px-4 sm:gap-6 sm:px-6 lg:w-full lg:max-w-[1400px]">
          {children}
        </ul>
      </div>
    </div>
  );
}

function Hook() {
  return (
    <svg viewBox="0 0 24 40" fill="none" aria-hidden="true" className="mx-auto block h-10 w-6 text-[var(--hook)]">
      <path
        d="M5 11a7 7 0 1 1 11 5.7c-2.4 1.7-4 3.1-4 6.3v17"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const hangerClass = 'w-40 shrink-0 sm:w-56 lg:w-auto lg:min-w-0 lg:flex-1 lg:basis-0';

/** Streams in behind the hero; the same-sized placeholder keeps the page still. */
export function HomeRailFallback() {
  return (
    <section className="h-[420px] overflow-hidden" aria-hidden="true">
      <div className="h-5" />
      <Rail>
        {LENGTHS.map((length, i) => (
          <li key={i} className={hangerClass}>
            <Hook />
            <div className={`skeleton !rounded-[var(--r-md)] ${length}`} />
          </li>
        ))}
      </Rail>
    </section>
  );
}

export default async function HomeRail({ term }: { term: string }) {
  let items: Item[];
  try {
    items = await getRailItems(term);
  } catch (error) {
    console.error('Home rail error:', error);
    return null;
  }

  const href = `/search?q=${encodeURIComponent(term)}`;

  return (
    <section aria-labelledby="rail-title">
      <div className="mx-auto flex max-w-[1400px] items-baseline justify-between gap-4 px-4 text-sm sm:px-6">
        <h2 id="rail-title" className="min-w-0 truncate text-[var(--text-muted)]">
          On the rail now: <span className="capitalize text-[var(--text)]">{term}</span>
        </h2>
        <Link
          href={href}
          className="shrink-0 text-[var(--text)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text)]"
        >
          See all
        </Link>
      </div>
      <Rail>
        {items.map((item, i) => (
          <li key={item.id} className={hangerClass}>
            <a href={item.external_url} target="_blank" rel="noopener noreferrer" className="group block">
              <Hook />
              <span
                className={`relative block overflow-hidden rounded-[var(--r-md)] bg-[var(--bg-subtle)] ${LENGTHS[i % LENGTHS.length]}`}
              >
                <Image
                  src={item.image_url}
                  alt=""
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 224px, 20vw"
                  className="object-cover transition-opacity duration-150 group-hover:opacity-90"
                />
                {/* Keeps white photos from dissolving into the light page. */}
                <span className="absolute inset-0 rounded-[var(--r-md)] ring-1 ring-inset ring-[color-mix(in_srgb,var(--text)_10%,transparent)]" />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-2">
                <span className="tnum text-base font-medium">{formatPrice(item.price, item.currency)}</span>
                <span className="text-[13px] text-[var(--text-muted)]">{PLATFORMS[item.platform].label}</span>
              </span>
              <span className="block truncate text-[13px] text-[var(--text-muted)]">{item.title}</span>
            </a>
          </li>
        ))}
      </Rail>
    </section>
  );
}
