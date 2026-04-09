import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ListingCardImage } from '@/components/marketplace/listing-card-image';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import type { CarWithImages, PriceEvaluationLevel } from '@/types/car';

type CarCardWithOptionalPriceEvaluation = CarWithImages & {
  priceEvaluation?: {
    level: PriceEvaluationLevel;
    label: string;
    trendText: string;
    tooltip: string;
  } | null;
};

interface CarCardProps {
  car: CarCardWithOptionalPriceEvaluation;
  initialIsFavorited?: boolean;
  isAuthenticated?: boolean;
  priority?: boolean;
}

const PRICE_BADGE_STYLES: Record<PriceEvaluationLevel, string> = {
  excellent: 'bg-emerald-800 text-white',
  very_good: 'bg-emerald-600 text-white',
  fair: 'bg-yellow-400 text-yellow-950',
  high: 'bg-orange-500 text-white',
  overpriced: 'bg-red-600 text-white',
};

export function CarCard({
  car,
  initialIsFavorited = false,
  isAuthenticated = false,
  priority = false,
}: CarCardProps) {
  return (
    <Link href={`/cars/${car.public_slug}`} className="block group">
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
        {/* Image — stable aspect ratio, no CLS */}
        <ListingCardImage src={car.cover_image_url} alt={car.title} priority={priority}>
          <div className="absolute top-2 right-2 z-10">
            <FavoriteButton
              carId={car.id}
              initialIsFavorited={initialIsFavorited}
              isAuthenticated={isAuthenticated}
              className="w-9 h-9"
            />
          </div>

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {car.video_url && (
              <Badge variant="success" size="sm" className="shadow-md">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                </svg>
                Video
              </Badge>
            )}
          </div>

          {/* Image count */}
          {car.images && car.images.length > 0 && (
            <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
              </svg>
              {car.images.length}
            </div>
          )}
        </ListingCardImage>

        {/* Content */}
        <div className="p-4">
          {/* Price - Large and Bold */}
          <div className="mb-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-gray-900">
                {car.price.toLocaleString()}
              </span>
              <span className="text-base text-gray-500 font-medium">{car.currency}</span>
            </div>

            {car.priceEvaluation && (
              <div className="mt-2">
                <div
                  className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide ${PRICE_BADGE_STYLES[car.priceEvaluation.level]}`}
                  title={car.priceEvaluation.tooltip}
                >
                  {car.priceEvaluation.label}
                </div>
                <p className="mt-1 text-xs text-gray-600" title={car.priceEvaluation.tooltip}>
                  {car.priceEvaluation.trendText}
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <h3 className="text-base font-semibold text-gray-900 mb-2 line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {car.make} {car.model}
          </h3>

          {/* Details Row */}
          <div className="flex items-center text-sm text-gray-600 gap-2 mb-2">
            <span>{car.year}</span>
            <span>•</span>
            {car.mileage && (
              <>
                <span>{car.mileage.toLocaleString()} km</span>
                <span>•</span>
              </>
            )}
            <span>{car.city}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
