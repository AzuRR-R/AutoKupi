'use client';

import { useState, useEffect } from 'react';
import type { CarImage } from '@/types/car';

type PublicGalleryProps = {
  images: CarImage[];
  carTitle: string;
};

export function PublicGallery({ images, carTitle }: PublicGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isLightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        goToPrevious();
      } else if (e.key === 'ArrowRight') {
        goToNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, currentIndex]);

  // Prevent body scroll when lightbox is open
  useEffect(() => {
    if (isLightboxOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isLightboxOpen]);

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const openLightbox = (index: number) => {
    setCurrentIndex(index);
    setIsLightboxOpen(true);
  };

  if (images.length === 0) {
    return (
      <div className="h-96 bg-gray-200 flex items-center justify-center">
        <p className="text-gray-500">Nema dostupnih slika</p>
      </div>
    );
  }

  const currentImage = images[currentIndex];

  return (
    <>
      {/* Main Gallery */}
      <div className="relative">
        {/* Main/Cover Image */}
        <div 
          className="relative bg-gray-200 cursor-pointer group"
          onClick={() => openLightbox(currentIndex)}
        >
          <img
            src={currentImage.public_url}
            alt={carTitle}
            className="w-full h-96 object-cover transition-opacity group-hover:opacity-90"
          />
          <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white text-sm px-3 py-1 rounded">
            {currentIndex + 1} / {images.length}
          </div>
          {/* Zoom hint */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-black bg-opacity-50 text-white px-4 py-2 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
              </svg>
            </div>
          </div>
        </div>
        
        {/* Thumbnail Gallery */}
        {images.length > 1 && (
          <div className="p-4 bg-gray-50">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Sve slike ({images.length})
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {images.map((image, index) => (
                <div 
                  key={image.id} 
                  className="relative cursor-pointer"
                  onClick={() => setCurrentIndex(index)}
                >
                  <img
                    src={image.public_url}
                    alt={`${carTitle} - Image ${index + 1}`}
                    className={`w-full h-24 object-cover rounded transition-all ${
                      index === currentIndex 
                        ? 'border-4 border-indigo-500 ring-2 ring-indigo-300' 
                        : 'border-2 border-gray-300 hover:border-indigo-400'
                    }`}
                  />
                  {index === 0 && (
                    <span className="absolute top-1 left-1 bg-indigo-600 text-white text-xs px-1.5 py-0.5 rounded">
                      Naslovna
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {isLightboxOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black bg-opacity-95 flex items-center justify-center"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Close Button */}
          <button
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-50"
            aria-label="Zatvori"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Image Counter */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 text-white text-lg font-medium z-50">
            {currentIndex + 1} / {images.length}
          </div>

          {/* Previous Button */}
          {images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToPrevious();
              }}
              className="absolute left-4 text-white hover:text-gray-300 z-50 bg-black bg-opacity-50 rounded-full p-3 hover:bg-opacity-75 transition-all"
              aria-label="Prethodna slika"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Main Image */}
          <div 
            className="relative max-w-7xl max-h-[90vh] mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentImage.public_url}
              alt={`${carTitle} - Image ${currentIndex + 1}`}
              className="max-w-full max-h-[90vh] object-contain"
            />
            {currentIndex === 0 && (
              <span className="absolute top-4 left-4 bg-indigo-600 text-white text-sm px-3 py-1.5 rounded">
                Naslovna
              </span>
            )}
          </div>

          {/* Next Button */}
          {images.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              className="absolute right-4 text-white hover:text-gray-300 z-50 bg-black bg-opacity-50 rounded-full p-3 hover:bg-opacity-75 transition-all"
              aria-label="Sljedeća slika"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Keyboard Hints */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm opacity-75">
            <span className="hidden sm:inline">Koristite strelice za navigaciju • </span>
            Pritisnite ESC ili kliknite van slike za zatvaranje
          </div>
        </div>
      )}
    </>
  );
}
