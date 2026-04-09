'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { generateVideoAction } from '@/app/actions/video';

interface RegenerateVideoButtonProps {
  carId: string;
  hasImages: boolean;
}

export function RegenerateVideoButton({ carId, hasImages }: RegenerateVideoButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  const handleRegenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateVideoAction(carId);
      if (result.success) {
        router.refresh();
      } else {
      alert(`Greška pri generisanju videa: ${result.error}`);
      }
    } catch (error) {
      alert('Došlo je do greške pri generisanju videa');
    } finally {
      setIsGenerating(false);
      setShowConfirm(false);
    }
  };

  if (!hasImages) {
    return (
      <Button variant="secondary" disabled>
        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        Prvo dodajte slike
      </Button>
    );
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setShowConfirm(true)}
        disabled={isGenerating}
      >
        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        Regeneriši video
      </Button>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Regenerisati video?
            </h3>
            <p className="text-gray-600 mb-6">
              Ovo će zamijeniti trenutni video. Proces može potrajati nekoliko trenutaka. Nastaviti?
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="ghost"
                onClick={() => setShowConfirm(false)}
                disabled={isGenerating}
              >
                Otkaži
              </Button>
              <Button
                variant="primary"
                onClick={handleRegenerate}
                isLoading={isGenerating}
              >
                {isGenerating ? 'Generisanje...' : 'Da, regeneriši'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
