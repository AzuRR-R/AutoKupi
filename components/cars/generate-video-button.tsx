'use client';

import { useState, useTransition } from 'react';
import { generateVideoAction } from '@/app/actions/video';
import { useRouter } from 'next/navigation';

type GenerateVideoButtonProps = {
  carId: string;
  hasImages: boolean;
  currentVideoUrl?: string | null;
};

export function GenerateVideoButton({ carId, hasImages, currentVideoUrl }: GenerateVideoButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleGenerate = () => {
    if (!hasImages) {
      setError('Molimo dodajte slike prije generisanja videa');
      return;
    }

    if (!confirm('Generisati video od dodanih slika? Ovo može potrajati 30-60 sekundi.')) {
      return;
    }

    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const result = await generateVideoAction(carId);
      
      if (result.success) {
        setSuccess(true);
        setError(null);
        // Refresh the page to show new video
        router.refresh();
      } else {
        setError(result.error || 'Greška pri generisanju videa');
        setSuccess(false);
      }
    });
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={isPending || !hasImages}
        className="w-full px-4 py-3 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
      >
        {isPending ? (
          <span className="flex items-center justify-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generisanje videa...
          </span>
        ) : currentVideoUrl ? (
          '🔄 Regeneriši video'
        ) : (
          '🎬 Generiši video'
        )}
      </button>

      {!hasImages && (
        <p className="text-sm text-amber-600">
          ⚠️ Dodajte slike za generisanje videa
        </p>
      )}

      {isPending && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded text-sm">
          <p className="font-medium">Generisanje videa...</p>
          <p className="text-xs mt-1">Ovo može potrajati 30-60 sekundi. Molimo sačekajte.</p>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          <p className="font-medium">Greška:</p>
          <p className="text-xs mt-1">{error}</p>
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">
          <p className="font-medium">✅ Video uspješno generisan!</p>
          <p className="text-xs mt-1">Video je spreman za objavljivanje.</p>
        </div>
      )}
    </div>
  );
}
