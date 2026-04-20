import { Suspense } from 'react';
import type { Metadata } from 'next';
import { searchCars, parseMarketplaceFilters } from '@/lib/db/marketplace';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { CategoryFilters } from '@/components/marketplace/category-filters';
import { FiltersSidebar } from '@/components/marketplace/filters-sidebar';
import { CarCard } from '@/components/marketplace/car-card';
import { SortSelect } from '@/components/marketplace/sort-select';
import { ActiveFilterChips } from '@/components/marketplace/active-filter-chips';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getFavoriteIds } from '@/app/actions/favorites';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AutoPost — Kupite i prodajte automobile u BiH',
  description:
    'Najveći auto marketplace u Bosni i Hercegovini. Hiljade oglasa za polovne automobile.',
  openGraph: {
    title: 'AutoPost — Auto marketplace BiH',
    description: 'Kupite ili prodajte auto brzo i jednostavno.',
    images: [{ url: '/og-default.jpg', width: 1200, height: 630 }],
    locale: 'bs_BA',
    siteName: 'AutoPost',
  },
};

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function HomePage({ searchParams }: Props) {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const awaitedSearchParams = await searchParams;
  
  // Parse filters from URL
  const filters = parseMarketplaceFilters(awaitedSearchParams);
  
  // Search cars with filters
  const { cars, total } = await searchCars(filters);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const favoriteIds = user ? await getFavoriteIds() : [];
  const favoriteIdsSet = new Set(favoriteIds);

  // Check if any filters are active
  const hasActiveFilters = filters.q || filters.make || filters.model || filters.variant_id ||
    filters.city || filters.minPrice || filters.maxPrice || filters.minYear || filters.maxYear ||
    filters.hasVideo || filters.quick;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />

      {/* Category Filters */}
      <CategoryFilters />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Filters Sidebar - Desktop */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <FiltersSidebar />
          </aside>

          {/* Cars Grid */}
          <main className="flex-1">
            {/* Results Header */}
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {hasActiveFilters ? 'Search Results' : 'All Cars'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {total} {total === 1 ? 'listing' : 'listings'} found
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* Sort Select */}
                <SortSelect />

                {/* Mobile Filter Button */}
                <button className="lg:hidden px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                  <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  Filters
                </button>
              </div>
            </div>

            {/* Active filter chips — client component reads its own search params */}
            <Suspense fallback={null}>
              <ActiveFilterChips />
            </Suspense>

            {/* Cars Grid */}
            {cars.length === 0 ? (
              /* ── Empty state ─────────────────────────────────────────── */
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
                  <svg
                    className="h-10 w-10 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {hasActiveFilters ? 'Nema rezultata' : 'Još nema oglasa'}
                </h3>
                <p className="text-gray-500 mb-8 max-w-sm mx-auto">
                  {hasActiveFilters
                    ? 'Pokušaj proširiti filtere ili resetovati pretragu.'
                    : 'Budi prvi koji će objaviti oglas za auto!'}
                </p>
                {hasActiveFilters ? (
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-colors shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Resetuj filtere
                  </Link>
                ) : (
                  <Link
                    href="/post"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-colors shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Objavi oglas
                  </Link>
                )}
              </div>
            ) : (
              /* ── Results grid — fade-in on load ──────────────────────── */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-300">
                {cars.map((car, index) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    initialIsFavorited={favoriteIdsSet.has(car.id)}
                    isAuthenticated={!!user}
                    priority={index === 0}
                  />
                ))}
              </div>
            )}

            {/* Pagination Info */}
            {cars.length > 0 && total > cars.length && (
              <div className="mt-8 text-center text-sm text-gray-600">
                Showing {cars.length} of {total} results
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Sticky Post Button */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg">
        <Link
          href="/admin/cars/new"
          className="block w-full px-6 py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 font-medium transition-colors"
        >
          <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Post Ad
        </Link>
      </div>
    </div>
  );
}
