import { CarCard } from '@/components/marketplace/car-card';
import type { CarWithImages } from '@/types/car';

type Props = {
  listings: CarWithImages[];
};

export function SellerListingsGrid({ listings }: Props) {
  if (!listings.length) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-600">
        Ovaj prodavač trenutno nema aktivnih oglasa.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {listings.map((car) => (
        <CarCard key={car.id} car={car} />
      ))}
    </div>
  );
}
