import Image from 'next/image';
import type { ReactNode } from 'react';

interface ListingCardImageProps {
  /** Supabase public URL or any remote URL configured in next.config.js */
  src: string | null | undefined;
  alt: string;
  /** Mark image as high-priority for LCP/preload */
  priority?: boolean;
  /** Overlay badges / counters rendered on top of the image */
  children?: ReactNode;
}

/**
 * Stable-aspect-ratio image frame for listing cards.
 * Uses next/image `fill` so the intrinsic image size never causes CLS.
 * Aspect ratio is fixed at 4:3 — matches the skeleton in app/loading.tsx.
 */
export function ListingCardImage({ src, alt, priority = false, children }: ListingCardImageProps) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-gray-300">
          <svg
            className="w-16 h-16"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
      )}
      {/* Overlay slot — badges, counters, etc. */}
      {children}
    </div>
  );
}
