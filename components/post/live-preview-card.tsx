'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Calendar, Gauge } from 'lucide-react';

interface LivePreviewCardProps {
  title?: string;
  make?: string;
  model?: string;
  year?: number;
  price?: number;
  city?: string;
  mileage?: number;
  coverImage?: string;
}

export function LivePreviewCard({
  title,
  make,
  model,
  year,
  price,
  city,
  mileage,
  coverImage,
}: LivePreviewCardProps) {
  const displayTitle = title || (make && model && year ? `${make} ${model} ${year}` : 'Naslov vašeg vozila');
  const displayPrice = price ? `${price.toLocaleString()} BAM` : '0 BAM';

  return (
    <Card className="overflow-hidden">
      {/* Image */}
      <div className="aspect-video bg-gray-100 relative">
        {coverImage ? (
          <img
            src={coverImage}
            alt={displayTitle}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg
              className="w-16 h-16"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
        <Badge className="absolute top-2 right-2 bg-blue-600">
          Pregled
        </Badge>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1">
          {displayTitle}
        </h3>

        <div className="text-2xl font-bold text-blue-600 mb-3">
          {displayPrice}
        </div>

        <div className="space-y-2 text-sm text-gray-600">
          {city && (
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>{city}</span>
            </div>
          )}
          
          {year && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{year}</span>
            </div>
          )}
          
          {mileage && (
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4" />
              <span>{mileage.toLocaleString()} km</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
