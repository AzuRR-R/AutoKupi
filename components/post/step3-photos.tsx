'use client';

import { useEffect, useMemo, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Upload, X } from 'lucide-react';
import heic2any from 'heic2any';
import { getCroppedImageBlob } from '@/lib/utils/image-crop';

interface Step3Data {
  images: File[];
  coverImageIndex: number;
}

interface Step3Props {
  data: Step3Data;
  onChange: (data: Step3Data) => void;
  onNext?: () => void;
  onBack?: () => void;
  hideNavigation?: boolean;
}

const MAX_IMAGES = 8;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const LISTING_CARD_ASPECT_RATIO = 4 / 3;

const isHeicLikeFile = (file: File): boolean => {
  const name = file.name.toLowerCase();
  return (
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
};

const isSupportedImageFile = (file: File): boolean => {
  const name = file.name.toLowerCase();
  const hasHeicExt = name.endsWith('.heic') || name.endsWith('.heif');
  // some browsers may provide empty MIME for HEIC/HEIF
  return file.type.startsWith('image/') || (file.type === '' && hasHeicExt) || hasHeicExt;
};

const convertHeicToJpeg = async (file: File): Promise<File> => {
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.9,
  });

  const blob = Array.isArray(converted) ? converted[0] : converted;

  return new File(
    [blob as BlobPart],
    file.name.replace(/\.heic$/i, '.jpg').replace(/\.heif$/i, '.jpg'),
    {
      type: 'image/jpeg',
      lastModified: Date.now(),
    },
  );
};

export function Step3Photos({
  data,
  onChange,
  onNext,
  onBack,
  hideNavigation = false,
}: Step3Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dragActive, setDragActive] = useState(false);

  const [fileQueue, setFileQueue] = useState<File[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [showCropModal, setShowCropModal] = useState(false);
  const [currentImageSrc, setCurrentImageSrc] = useState<string | null>(null);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const [thumbnailUrls, setThumbnailUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = data.images.map((file) => URL.createObjectURL(file));
    setThumbnailUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [data.images]);

  const currentFile = useMemo(() => fileQueue[queueIndex] ?? null, [fileQueue, queueIndex]);

  useEffect(() => {
    if (!currentFile) {
      setCurrentImageSrc(null);
      return;
    }

    const url = URL.createObjectURL(currentFile);
    setCurrentImageSrc(url);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);

    return () => URL.revokeObjectURL(url);
  }, [currentFile]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.images || data.images.length === 0) {
      newErrors.images = 'Potrebna je najmanje jedna fotografija';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      onNext?.();
    }
  };

  const beginCroppingQueue = async (files: FileList | null) => {
    if (!files) return;

    const validImages = Array.from(files).filter((file) => {
      if (!isSupportedImageFile(file)) return false;
      if (file.size > MAX_FILE_SIZE) return false;
      return true;
    });

    const totalImages = data.images.length + validImages.length;
    if (totalImages > MAX_IMAGES) {
      setErrors({ images: `Maksimalno ${MAX_IMAGES} slika je dozvoljeno` });
      return;
    }

    if (validImages.length === 0) return;

    try {
      const processedFiles = await Promise.all(
        validImages.map(async (file) => {
          if (isHeicLikeFile(file)) {
            return await convertHeicToJpeg(file);
          }
          return file;
        }),
      );

      setFileQueue(processedFiles);
      setQueueIndex(0);
      setShowCropModal(true);
      setErrors({});
    } catch (error) {
      console.error('[Step3Photos] HEIC conversion failed:', error);
      setErrors({ images: 'HEIC/HEIF slika nije mogla biti konvertovana. Pokušajte ponovo.' });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    beginCroppingQueue(e.dataTransfer.files);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const clearCropState = () => {
    setFileQueue([]);
    setQueueIndex(0);
    setShowCropModal(false);
    setCurrentImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
  };

  const moveToNextOrClose = () => {
    if (queueIndex < fileQueue.length - 1) {
      setQueueIndex((prev) => prev + 1);
    } else {
      clearCropState();
    }
  };

  const handleConfirmCrop = async () => {
    if (!currentFile || !currentImageSrc || !croppedAreaPixels) return;

    try {
      const mimeType = currentFile.type || 'image/jpeg';
      const croppedBlob = await getCroppedImageBlob(currentImageSrc, croppedAreaPixels, mimeType);

      const extension = mimeType.split('/')[1] || 'jpg';
      const baseName = currentFile.name.replace(/\.[^/.]+$/, '');
      const croppedFile = new File([croppedBlob], `${baseName}-cropped.${extension}`, {
        type: mimeType,
        lastModified: Date.now(),
      });

      onChange({
        ...data,
        images: [...data.images, croppedFile],
      });

      moveToNextOrClose();
    } catch (error) {
      console.error('[Step3Photos] Crop failed:', error);
      setErrors({ images: 'Greška pri obradi slike. Pokušajte ponovo.' });
      clearCropState();
    }
  };

  const handleCancelCrop = () => {
    moveToNextOrClose();
  };

  const removeImage = (index: number) => {
    const newImages = data.images.filter((_, i) => i !== index);
    let newCoverIndex = data.coverImageIndex;

    if (index === data.coverImageIndex) {
      newCoverIndex = 0;
    } else if (index < data.coverImageIndex) {
      newCoverIndex = data.coverImageIndex - 1;
    }

    onChange({
      images: newImages,
      coverImageIndex: newCoverIndex,
    });
  };

  const setCoverImage = (index: number) => {
    onChange({
      ...data,
      coverImageIndex: index,
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Dodajte fotografije</h2>
        <p className="text-gray-600">
          Dodajte do {MAX_IMAGES} fotografija. Prva fotografija bit će naslovna slika.
        </p>
      </div>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <input
          type="file"
          id="file-upload"
          multiple
          accept="image/*,.heic,.heif"
          onChange={(e) => beginCroppingQueue(e.target.files)}
          className="hidden"
          disabled={data.images.length >= MAX_IMAGES}
        />

        <label
          htmlFor="file-upload"
          className={`cursor-pointer ${
            data.images.length >= MAX_IMAGES ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-lg font-medium text-gray-700 mb-2">
            Prevucite fotografije ovdje ili kliknite za upload
          </p>
          <p className="text-sm text-gray-500">
            PNG, JPG, WebP do 5MB svaka ({data.images.length}/{MAX_IMAGES} dodano)
          </p>
        </label>
      </div>

      {errors.images && <p className="text-red-500 text-sm">{errors.images}</p>}

      {data.images.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            Dodane fotografije ({data.images.length})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {data.images.map((file, index) => (
              <div
                key={index}
                className={`relative aspect-square rounded-lg overflow-hidden border-2 ${
                  index === data.coverImageIndex ? 'border-blue-500' : 'border-gray-200'
                }`}
              >
                <img
                  src={thumbnailUrls[index]}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-full object-cover"
                />

                {index === data.coverImageIndex && (
                  <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                    Naslovna
                  </div>
                )}

                <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 transition-all flex items-center justify-center gap-2 opacity-0 hover:opacity-100">
                  {index !== data.coverImageIndex && (
                    <button
                      type="button"
                      onClick={() => setCoverImage(index)}
                      className="px-3 py-1 bg-white text-gray-900 text-sm rounded hover:bg-gray-100"
                    >
                      Postavi kao naslovnu
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded">
                  Crop preview
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">📸 Savjeti za fotografije:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Koristite prirodno dnevno svjetlo za najbolje rezultate</li>
          <li>• Fotografišite iz više uglova (sprijeda, straga, sa strane, unutrašnjost)</li>
          <li>• Operite vozilo prije fotografisanja</li>
          <li>• Izbjegavajte mutne ili tamne fotografije</li>
          <li>• Iskreno prikažite eventualna oštećenja</li>
          <li>• Prva fotografija bit će glavna slika oglasa</li>
        </ul>
      </div>

      {showCropModal && currentImageSrc && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                Prilagodite fotografiju ({queueIndex + 1}/{fileQueue.length})
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Odaberite dio slike koji će biti vidljiv na kartici oglasa (4:3).
              </p>
            </div>

            <div className="relative w-full h-[45vh] sm:h-[55vh] bg-gray-900">
              <Cropper
                image={currentImageSrc}
                crop={crop}
                zoom={zoom}
                aspect={LISTING_CARD_ASPECT_RATIO}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
                objectFit="contain"
              />
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Zoom</label>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelCrop}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Odustani
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCrop}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  Potvrdi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!hideNavigation && (
        <div className="flex justify-between pt-4">
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            Nazad
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Dalje: Pregled
          </button>
        </div>
      )}
    </div>
  );
}
