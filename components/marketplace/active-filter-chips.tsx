'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

/** Maps each query param key to a human-readable label function */
const FILTER_LABELS: Record<string, (value: string) => string> = {
  make: (v) => `Marka: ${v}`,
  model: (v) => `Model: ${v}`,
  models: (v) => `Modeli: ${v.split(',').join(', ')}`,
  city: (v) => `Grad: ${v}`,
  minPrice: (v) => `Od ${Number(v).toLocaleString('bs-BA')} BAM`,
  maxPrice: (v) => `Do ${Number(v).toLocaleString('bs-BA')} BAM`,
  minYear: (v) => `Od ${v}`,
  maxYear: (v) => `Do ${v}`,
  q: (v) => `Pretraga: ${v}`,
  hasVideo: () => 'Sa videom',
};

/**
 * When a chip is removed, these sibling params must also be removed.
 * e.g. removing "variant" chip must also clear the "variant_id" FK param,
 * otherwise the FK filter keeps applying without a visible chip.
 */
const COUPLED_REMOVALS: Record<string, string[]> = {
  make: ['model', 'models', 'variant', 'variant_id'],
  model: ['variant', 'variant_id'],
  models: ['model', 'variant', 'variant_id'],
};

/**
 * Renders active filter chips above the results grid.
 * Each chip removes its own query param on click.
 * "Očisti sve" resets to "/".
 *
 * Must be wrapped in <Suspense> at the call site because it uses useSearchParams().
 */
export function ActiveFilterChips() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Build chip list from current URL params
  const chips = Array.from(searchParams.entries()).filter(
    ([key, value]) => key in FILTER_LABELS && value !== ''
  );

  if (chips.length === 0) return null;

  function removeParam(key: string) {
    const next = new URLSearchParams(searchParams.toString());
    next.delete(key);
    // Remove any silently-coupled params (e.g. variant_id when variant chip is clicked)
    COUPLED_REMOVALS[key]?.forEach((coupled) => next.delete(coupled));
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `/?${qs}` : '/');
    });
  }

  function clearAll() {
    startTransition(() => {
      router.push('/');
    });
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map(([key, value]) => (
        <button
          key={key}
          onClick={() => removeParam(key)}
          disabled={isPending}
          aria-label={`Ukloni filter: ${FILTER_LABELS[key]!(value)}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 bg-white text-sm text-gray-700 hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{FILTER_LABELS[key]!(value)}</span>
          {/* X icon */}
          <svg
            className="w-3.5 h-3.5 text-gray-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      ))}

      {/* Clear all */}
      <button
        onClick={clearAll}
        disabled={isPending}
        className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ml-1"
      >
        Očisti sve
      </button>
    </div>
  );
}
