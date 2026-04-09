'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BackButton } from '@/components/ui/back-button';

/** Maps known /my sub-segments to Bosnian page titles */
const SEGMENT_TITLES: Record<string, string> = {
  my: 'Moji oglasi',
  edit: 'Uredi oglas',
  new: 'Novi oglas',
  settings: 'Postavke',
};

/** Derive a human-readable title from the current pathname */
function getTitle(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length <= 1) return 'Moji oglasi';

  // If the last segment looks like a UUID/numeric ID, use the one before it
  const last = segments[segments.length - 1];
  const key = /^[0-9a-f-]{8,}$/i.test(last)
    ? segments[segments.length - 2]
    : last;

  return SEGMENT_TITLES[key] ?? 'Moji oglasi';
}

/**
 * Sticky top bar rendered by app/my/layout.tsx.
 * Provides: BackButton · breadcrumb · dynamic page title.
 * Responsive: breadcrumb hidden on mobile, full row on sm+.
 */
export function MyTopBar() {
  const pathname = usePathname();
  const title = getTitle(pathname);
  const isRoot = pathname === '/my';

  return (
    /* Sticky wrapper — matches bg-gray-50 page background so content
       doesn't bleed through the gap above the rounded card */
    <div className="sticky top-0 z-30 bg-gray-50 px-4 sm:px-6 lg:px-8 pt-4 pb-2">
      <div className="max-w-7xl mx-auto">
        {/* Premium card */}
        <div className="bg-white/90 backdrop-blur-md border border-gray-200 rounded-2xl shadow-sm px-5 py-3">
          <div className="flex items-center gap-3">

            {/* ← Back */}
            <BackButton fallbackHref="/" />

            {/* Vertical divider — desktop only */}
            <div className="hidden sm:block h-5 w-px bg-gray-200 flex-shrink-0" aria-hidden="true" />

            {/* Breadcrumb + title */}
            <div className="flex flex-col justify-center min-w-0 flex-1">
              {/* Breadcrumb — desktop only */}
              <nav
                className="hidden sm:flex items-center gap-1 text-xs text-gray-400 leading-none mb-0.5"
                aria-label="Breadcrumb"
              >
                <Link
                  href="/"
                  className="hover:text-teal-600 transition-colors"
                >
                  Početna
                </Link>
                <span aria-hidden="true">/</span>

                {isRoot ? (
                  <span className="text-gray-600 font-medium">Moji oglasi</span>
                ) : (
                  <>
                    <Link
                      href="/my"
                      className="hover:text-teal-600 transition-colors"
                    >
                      Moji oglasi
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-gray-600 font-medium truncate">{title}</span>
                  </>
                )}
              </nav>

              {/* Page title */}
              <p className="text-sm sm:text-base font-semibold text-gray-900 leading-tight truncate">
                {title}
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
