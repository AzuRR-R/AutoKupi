'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useTransition } from 'react';

interface BackButtonProps {
  /** Fallback URL if there is no browser history to go back to. Defaults to "/". */
  fallbackHref?: string;
  /** Button label. Defaults to "Nazad". */
  label?: string;
}

/**
 * Client-side back button.
 * - Calls router.back() on click.
 * - After 150 ms, if the URL hasn't changed (no history entry existed),
 *   falls back to `fallbackHref` via router.push() — handles direct visits
 *   (refresh / bookmark) without a full page reload.
 * - Disabled while the navigation transition is in flight.
 */
export function BackButton({ fallbackHref = '/', label = 'Nazad' }: BackButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    const pathBeforeBack = pathname;

    startTransition(() => {
      router.back();
    });

    // Fallback: if still on the same path after 150 ms, router.back() had no
    // history entry — navigate to the fallback URL instead.
    setTimeout(() => {
      if (window.location.pathname === pathBeforeBack) {
        router.push(fallbackHref);
      }
    }, 150);
  }

  return (
    <button
      onClick={handleClick}
      type="button"
      aria-label={label}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {/* Left arrow */}
      <svg
        className="w-4 h-4 flex-shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 19l-7-7 7-7"
        />
      </svg>
      {label}
    </button>
  );
}
