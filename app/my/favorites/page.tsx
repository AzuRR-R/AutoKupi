import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { CarCard } from '@/components/marketplace/car-card';
import { createClient } from '@/lib/supabase/server';
import { getFavoritedCars, getFavoriteIds } from '@/app/actions/favorites';
import type { CarWithImages } from '@/types/car';

export const dynamic = 'force-dynamic';

export default async function MyFavoritesPage() {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in');
  }

  const [cars, favoriteIds] = await Promise.all([getFavoritedCars(), getFavoriteIds()]);
  const typedCars = cars as CarWithImages[];
  const favoriteIdsSet = new Set(favoriteIds);

  return (
    <div className="min-h-screen bg-gray-50">
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Sačuvani oglasi</h1>
          <p className="text-sm text-gray-600 mt-1">
            {cars.length} {cars.length === 1 ? 'oglas' : 'oglasa'}
          </p>
        </div>

        {cars.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Nemate sačuvanih oglasa</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">
              Sačuvajte oglase klikom na srce kako biste ih kasnije lakše pronašli.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-colors shadow-sm"
            >
              Pogledaj oglase
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-300">
            {typedCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                initialIsFavorited={favoriteIdsSet.has(car.id)}
                isAuthenticated
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
