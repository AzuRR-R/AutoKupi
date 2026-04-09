'use client';

import { useState } from 'react';
import { uploadCarImageAction, deleteCarImageAction } from '@/app/actions/cars';
import type { CarImage } from '@/types/car';

type ImageUploaderProps = {
  carId: string;
  existingImages: CarImage[];
  onImagesChange?: () => void;
};

export function ImageUploader({ carId, existingImages, onImagesChange }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      // Upload each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('sortOrder', String(existingImages.length + i));

        const result = await uploadCarImageAction(carId, formData);
        
        if (!result.success) {
          setError(result.error || 'Greška pri uploadu slike');
          break;
        }
      }

      // Reset input
      e.target.value = '';
      
      // Notify parent
      if (onImagesChange) {
        onImagesChange();
      }
    } catch (err) {
      setError('Greška pri uploadu slika');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (image: CarImage) => {
    if (!confirm('Delete this image?')) return;

    try {
      const result = await deleteCarImageAction(image.id, image.storage_path, carId);
      
      if (!result.success) {
        setError(result.error || 'Greška pri brisanju slike');
        return;
      }

      // Notify parent
      if (onImagesChange) {
        onImagesChange();
      }
    } catch (err) {
      setError('Greška pri brisanju slike');
      console.error(err);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Slike vozila
        </label>
        <input
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          multiple
          onChange={handleFileChange}
          disabled={uploading}
          className="block w-full text-sm text-gray-500
            file:mr-4 file:py-2 file:px-4
            file:rounded file:border-0
            file:text-sm file:font-semibold
            file:bg-indigo-50 file:text-indigo-700
            hover:file:bg-indigo-100
            disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <p className="mt-1 text-sm text-gray-500">
          Dodajte do 8 slika. JPEG, PNG ili WebP. Maksimalno 5MB po slici.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          {error}
        </div>
      )}

      {uploading && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded text-sm">
          Uploadujem slike...
        </div>
      )}

      {existingImages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {existingImages.map((image, index) => (
            <div key={image.id} className="relative group">
              <img
                src={image.public_url}
                alt={`Car image ${index + 1}`}
                className="w-full h-32 object-cover rounded border border-gray-200"
              />
              {index === 0 && (
                <span className="absolute top-2 left-2 bg-indigo-600 text-white text-xs px-2 py-1 rounded">
                  Naslovna
                </span>
              )}
              <button
                type="button"
                onClick={() => handleDelete(image)}
                className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                title="Obriši sliku"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {existingImages.length === 0 && !uploading && (
        <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded">
          <p className="text-gray-500">Još nema dodanih slika</p>
        </div>
      )}
    </div>
  );
}
