'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import LiquidHeart from './LiquidHeart';
import type { Item } from '@/lib/types';
import { PLATFORMS, formatPrice, relativeTime } from '@/lib/platforms';

interface ItemCardProps {
  item: Item;
  isFavorite?: boolean;
  onFavoriteToggle?: (item: Item) => void;
  /** Stagger index for the entrance animation. */
  index?: number;
  /** When provided, the card opens the detail view instead of the marketplace. */
  onOpen?: (item: Item) => void;
}

export default function ItemCard({
  item,
  isFavorite = false,
  onFavoriteToggle,
  index = 0,
  onOpen,
}: ItemCardProps) {
  const [imageBroken, setImageBroken] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const platform = PLATFORMS[item.platform];
  const listed = relativeTime(item.listed_at);
  const hasImage = Boolean(item.image_url) && !imageBroken;
  const dropped = item.saved_price && item.saved_price.amount > item.price ? item.saved_price : null;
  // One quiet line instead of a row of badges.
  const facts = [item.size, item.condition].filter(Boolean).join(', ');

  return (
    <article
      className="group rise relative flex flex-col"
      style={{ animationDelay: `${Math.min(index, 12) * 28}ms` }}
    >
      {/* The shimmer stays until the photo itself is ready, then the photo fades
          in over it. Otherwise slow thumbnails leave a blank square. */}
      <div
        className={`relative aspect-[4/5] overflow-hidden rounded-[var(--r-sm)] bg-[var(--bg-subtle)] ${
          hasImage && !imageLoaded ? 'skeleton' : ''
        }`}
      >
        {hasImage ? (
          <Image
            src={item.image_url}
            alt=""
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-opacity duration-500 ${
              item.unavailable ? 'grayscale' : ''
            } ${imageLoaded ? 'opacity-100 group-hover:opacity-90 group-hover:duration-150' : 'opacity-0'}`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageBroken(true)}
            // Marketplace thumbnails already arrive at 13-27 KB, so resizing
            // them buys little and funnels every card through one optimizer
            // that manages ~5 images a second. Served straight from the CDN
            // they load in parallel instead.
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--text-faint)]">
            <ImageOff size={22} strokeWidth={1.5} />
            <span className="text-xs">No photo</span>
          </div>
        )}
      </div>

      <div className="flex items-start gap-1 pt-2.5">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="tnum text-[15px] font-semibold">
              {formatPrice(item.price, item.currency)}
            </span>
            {dropped && (
              <span className="tnum text-[13px] text-[var(--text-faint)]">
                <s>{formatPrice(dropped.amount, dropped.currency)}</s>{' '}
                <span className="text-[var(--ok)]">
                  {Math.round((1 - item.price / dropped.amount) * 100)}% off
                </span>
              </span>
            )}
          </p>

          <h3 className="mt-0.5 text-sm leading-snug" title={item.title}>
            {/* Stretched link makes the whole card a single hit target without
                nesting interactive elements inside an anchor. */}
            {onOpen ? (
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="block text-left after:absolute after:inset-0 after:z-10 after:content-['']"
              >
                <span className="clamp-2">{item.title}</span>
              </button>
            ) : (
              <a
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="after:absolute after:inset-0 after:z-10 after:content-['']"
              >
                <span className="clamp-2">{item.title}</span>
              </a>
            )}
          </h3>

          {/* Always rendered, so cards without a size or condition still line up. */}
          <p className="mt-0.5 min-h-[1.45em] truncate text-[13px] text-[var(--text-muted)] first-letter:capitalize">
            {item.unavailable ? 'No longer listed' : facts}
          </p>

          <p className="truncate text-[13px] text-[var(--text-faint)]" title={item.proxy?.note}>
            {platform.label}
            {item.proxy && ` via ${item.proxy.service}`}
            {listed && (
              <time dateTime={item.listed_at ?? undefined} className="hidden sm:inline">
                {`, ${listed}`}
              </time>
            )}
          </p>
        </div>

        {/* Sits above the stretched link so it stays clickable. */}
        {onFavoriteToggle && (
          <button
            type="button"
            onClick={() => onFavoriteToggle(item)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remove ${item.title} from saved` : `Save ${item.title}`}
            className="relative z-20 -mr-2.5 -mt-2.5 grid h-11 w-11 shrink-0 place-items-center text-[var(--text-faint)] transition-colors hover:text-[var(--text)]"
          >
            <LiquidHeart filled={isFavorite} />
          </button>
        )}
      </div>
    </article>
  );
}
