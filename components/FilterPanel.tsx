'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import type { Filters, Gender, Platform } from '@/lib/types';
import { PLATFORMS, LIVE_PLATFORM_IDS } from '@/lib/platforms';
import { CATEGORIES, categoryOfSubcategory, normalizeCategoryIds } from '@/lib/categories';
import { GENDERS } from '@/lib/gender';
import { selectedSizes } from '@/lib/filters';
import { SIZE_GROUPS, type SizeGroupId } from '@/lib/sizes';
import PriceSlider from './PriceSlider';
import { useDialog } from '@/lib/useDialog';
import { useGlide } from '@/lib/useGlide';

const CONDITIONS = ['new', 'like new', 'good', 'fair'];

interface FilterPanelProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  /** Per-platform result counts, used to annotate the platform list. */
  counts?: Partial<Record<Platform, number>>;
  /** Extra section at the end of the panel. */
  children?: React.ReactNode;
}

export function countActiveFilters(f: Filters): number {
  return (
    (f.platforms?.length ? 1 : 0) +
    (f.genders?.length ? 1 : 0) +
    (f.garments?.length ? 1 : 0) +
    (f.minPrice !== undefined || f.maxPrice !== undefined ? 1 : 0) +
    (selectedSizes(f).length ? 1 : 0) +
    (f.condition ? 1 : 0)
  );
}

/** Adds or removes `value`, returning undefined for an empty list. */
function toggle<T>(list: T[] | undefined, value: T): T[] | undefined {
  const current = list ?? [];
  const next = current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
  return next.length ? next : undefined;
}

export default function FilterPanel({
  filters,
  onFiltersChange,
  counts,
  children,
}: FilterPanelProps) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  useDialog(drawerRef, open, () => setOpen(false));

  // The drawer is hidden on wide screens, so turning a tablet sideways has to
  // close it. Left open, it would keep the page locked with nothing to close.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia('(min-width: 768px)');
    const close = () => setOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, [open]);
  const [sizeGroup, setSizeGroup] = useState<SizeGroupId>('alpha');
  const { container: sizeTabs, marker: sizeMarker } = useGlide<HTMLDivElement>(sizeGroup);
  const active = countActiveFilters(filters);

  const activeSizeGroup = SIZE_GROUPS.find((g) => g.id === sizeGroup) ?? SIZE_GROUPS[0];
  const sizes = selectedSizes(filters);
  const categories = normalizeCategoryIds(filters.garments ?? []);
  const subcategories = filters.subcategories ?? [];

  const toggleGender = (gender: Gender) =>
    onFiltersChange({ ...filters, genders: toggle(filters.genders, gender) });

  const toggleSize = (value: string) =>
    // `size` is the legacy single-size field; fold it into `sizes` on first edit.
    onFiltersChange({ ...filters, size: undefined, sizes: toggle(sizes, value) });

  const toggleCategory = (id: string) => {
    const next = toggle(categories, id);
    // Dropping a category drops any subcategories picked inside it.
    const keptSubs = subcategories.filter((s) => next?.includes(categoryOfSubcategory(s) ?? ''));
    onFiltersChange({
      ...filters,
      garments: next,
      subcategories: keptSubs.length ? keptSubs : undefined,
    });
  };

  const toggleSubcategory = (id: string) =>
    onFiltersChange({ ...filters, subcategories: toggle(filters.subcategories, id) });

  const togglePlatform = (platform: Platform) => {
    const current = filters.platforms ?? [];
    const next = current.includes(platform)
      ? current.filter((p) => p !== platform)
      : [...current, platform];
    onFiltersChange({ ...filters, platforms: next.length ? next : undefined });
  };

  // Empty string must clear the bound rather than become NaN.
  const priceHandler = (key: 'minPrice' | 'maxPrice') => (value: string) => {
    const parsed = value === '' ? undefined : Number(value);
    onFiltersChange({
      ...filters,
      [key]: parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined,
    });
  };

  const body = (
    <div>
      <Section title="Gender" count={filters.genders?.length}>
        {GENDERS.map(({ id, label }) => (
          <CheckRow
            key={id}
            checked={filters.genders?.includes(id) ?? false}
            onChange={() => toggleGender(id)}
          >
            {label}
          </CheckRow>
        ))}
        {filters.genders?.length ? (
          <p className="mt-1 text-[13px] leading-snug text-[var(--text-faint)]">
            Listings with no gender stated are kept as unisex.
          </p>
        ) : null}
      </Section>

      <Section title="Price">
        <PriceSlider
          min={filters.minPrice}
          max={filters.maxPrice}
          onChange={(minPrice, maxPrice) => onFiltersChange({ ...filters, minPrice, maxPrice })}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Min"
            value={filters.minPrice ?? ''}
            onChange={(e) => priceHandler('minPrice')(e.target.value)}
            aria-label="Minimum price"
            className="field tnum !px-2.5 !py-1.5 text-sm"
          />
          <input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Max"
            value={filters.maxPrice ?? ''}
            onChange={(e) => priceHandler('maxPrice')(e.target.value)}
            aria-label="Maximum price"
            className="field tnum !px-2.5 !py-1.5 text-sm"
          />
        </div>
      </Section>

      <Section title="Size" count={sizes.length}>
        {/* Grailed indexes clothing, waist, shoe and tailoring sizes in
            separate namespaces, so the picker mirrors those groups. */}
        <div
          ref={sizeTabs}
          role="tablist"
          aria-label="Size category"
          className="relative mb-3 flex justify-between border-b border-[var(--hairline)]"
        >
          <span
            ref={sizeMarker}
            aria-hidden="true"
            className="pointer-events-none absolute border-b-2 border-[var(--text)]"
          />
          {SIZE_GROUPS.map((group) => {
            const active = group.id === sizeGroup;
            const picked = group.options.filter((o) => sizes.includes(o.value)).length;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={picked ? `${group.label}, ${picked} selected` : group.label}
                data-glide-active={active}
                onClick={() => setSizeGroup(group.id)}
                className={`relative -mb-px py-2 text-[13px] transition-colors ${
                  active
                    ? 'text-[var(--text)]'
                    : 'text-[var(--text-faint)] hover:text-[var(--text)]'
                } ${picked ? 'font-medium' : ''}`}
              >
                {group.label.replace(' (US)', '')}
              </button>
            );
          })}
        </div>

        <div
          className={`thin-scroll grid max-h-48 gap-1.5 overflow-y-auto ${
            activeSizeGroup.options.some((o) => o.label.length > 5)
              ? 'grid-cols-2'
              : 'grid-cols-4'
          }`}
        >
          {activeSizeGroup.options.map((option) => {
            const selected = sizes.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleSize(option.value)}
                className={`tnum rounded-[var(--r-sm)] py-2 text-[13px] ring-1 ring-inset ring-[var(--hairline)] transition-colors ${
                  selected
                    ? 'bg-[var(--accent)] font-medium text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--accent-wash)] hover:text-[var(--text)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Type" count={categories.length}>
        {CATEGORIES.map((category) => {
          const checked = categories.includes(category.id);
          return (
            <div key={category.id}>
              <CheckRow checked={checked} onChange={() => toggleCategory(category.id)}>
                {category.label}
              </CheckRow>
              {/* Picking no subcategory keeps the whole category; picking some
                  narrows it to just those. */}
              {checked && (
                <div className="mb-1.5 pl-[26px]">
                  {category.subcategories.map((sub) => (
                    <CheckRow
                      key={sub.id}
                      checked={subcategories.includes(sub.id)}
                      onChange={() => toggleSubcategory(sub.id)}
                    >
                      {sub.label}
                    </CheckRow>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </Section>

      <Section title="Condition" count={filters.condition ? 1 : 0}>
        {CONDITIONS.map((condition) => {
          const selected = filters.condition === condition;
          return (
            <CheckRow
              key={condition}
              checked={selected}
              onChange={() =>
                onFiltersChange({ ...filters, condition: selected ? undefined : condition })
              }
            >
              <span className="inline-block first-letter:uppercase">{condition}</span>
            </CheckRow>
          );
        })}
      </Section>

      <Section title="Marketplace" count={filters.platforms?.length}>
        {LIVE_PLATFORM_IDS.map((id) => (
          <CheckRow
            key={id}
            checked={filters.platforms?.includes(id) ?? false}
            onChange={() => togglePlatform(id)}
            count={counts?.[id]}
          >
            {PLATFORMS[id].label}
          </CheckRow>
        ))}
      </Section>

      {children}
    </div>
  );

  const clearAll = active > 0 && (
    <button
      type="button"
      onClick={() => onFiltersChange({})}
      className="text-[13px] text-[var(--text-muted)] underline underline-offset-4 transition-colors hover:text-[var(--text)]"
    >
      Clear all
    </button>
  );

  return (
    <>
      {/* Mobile trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-secondary w-full md:hidden"
        aria-expanded={open}
      >
        Filters
        {active > 0 && <span className="tnum text-[var(--text-muted)]">{active}</span>}
      </button>

      {/* Desktop rail */}
      <aside className="hidden w-56 shrink-0 md:block">
        {/* The rail is sticky and scrolls itself. The cap leaves room for the
            header and page title, so its last option is on screen even before
            the page has been scrolled. */}
        <div className="thin-scroll sticky top-[72px] max-h-[calc(100dvh-12rem)] overflow-y-auto overscroll-contain pb-6 pr-3">
          <div className="flex items-baseline justify-between pb-3">
            <h2 className="text-sm font-medium">Filters</h2>
            {clearAll}
          </div>
          {body}
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[var(--r-lg)] bg-[var(--bg)]"
          >
            <div className="flex items-center gap-4 py-2 pl-5 pr-3">
              <h2 className="mr-auto text-base font-medium">Filters</h2>
              {clearAll}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-ghost btn-icon !p-2"
                aria-label="Close filters"
                data-autofocus
              >
                <X size={18} />
              </button>
            </div>
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
              {body}
            </div>
            <div className="border-t border-[var(--hairline)] p-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-primary w-full"
              >
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** One checkbox line. The native input stays, so keyboard and screen readers just work. */
function CheckRow({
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
    <label className="group/check flex min-h-11 cursor-pointer items-center gap-2.5 text-sm md:min-h-[30px]">
      <span className="relative grid h-4 w-4 shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-[3px] border border-[var(--hairline-strong)] transition-colors checked:border-[var(--accent)] checked:bg-[var(--accent)] group-hover/check:border-[var(--text-faint)]"
        />
        <Check
          size={12}
          strokeWidth={3}
          aria-hidden="true"
          className="pointer-events-none relative text-[var(--accent-contrast)] opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span
        className={`min-w-0 flex-1 transition-colors group-hover/check:text-[var(--text)] ${
          checked ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'
        }`}
      >
        {children}
      </span>
      {count !== undefined && (
        <span className="tnum text-[13px] text-[var(--text-faint)]">{count}</span>
      )}
    </label>
  );
}

/** A collapsible group. `details` brings its own keyboard behaviour. */
export function Section({
  title,
  count = 0,
  children,
}: {
  title: string;
  /** How many options are picked, shown so a closed group isn't forgotten. */
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <details open className="group/section border-t border-[var(--hairline)]">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {title}
        {count > 0 && <span className="tnum font-normal text-[var(--text-faint)]">{count}</span>}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="ml-auto text-[var(--text-faint)] transition-transform group-open/section:rotate-180"
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
