'use client';

import { useMemo, useState } from 'react';
import { decodeVinAction, type VinDecodedPatch } from '@/app/actions/vin';

interface VinInputProps {
  onDecoded: (patch: VinDecodedPatch) => void;
  onDecodeSuccess?: () => void;
  onManualEntry?: () => void;
  variant?: 'inline' | 'hero';
  hideManualHint?: boolean;
}

export function VinInput({
  onDecoded,
  onDecodeSuccess,
  onManualEntry,
  variant = 'inline',
  hideManualHint = false,
}: VinInputProps) {
  const [vin, setVin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const vinValue = useMemo(() => vin.trim().toUpperCase(), [vin]);
  const isValidLength = vinValue.length === 17;
  const isDisabled = loading || !isValidLength;

  const handleDecode = async () => {
    if (!isValidLength || loading) return;

    setLoading(true);
    setError('');
    setSuccess('');

    const result = await decodeVinAction(vinValue);

    if (!result.success) {
      setError(result.error);
      setLoading(false);
      return;
    }

    onDecoded(result.data);
    onDecodeSuccess?.();
    setSuccess('Podaci uspješno učitani — provjeri i dopuni po potrebi');
    setLoading(false);
  };

  return (
    <section
      className={
        variant === 'hero'
          ? 'rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-lg'
          : 'rounded-xl border border-blue-200 bg-blue-50/50 p-4 md:p-5'
      }
    >
      {variant === 'hero' ? (
        <>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l1.5-4.5A2 2 0 016.4 6h11.2a2 2 0 011.9 1.5L21 12m-1 0v5a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H7v1a1 1 0 01-1 1H5a1 1 0 01-1-1v-5m0 0h17M7 12h.01M17 12h.01" />
            </svg>
          </div>
          <h2 className="text-center text-2xl md:text-3xl font-bold text-gray-900">Unesi VIN broj tvog vozila</h2>
          <p className="text-center text-gray-600 mt-2">Automatski ćemo popuniti podatke o autu</p>
        </>
      ) : (
        <>
          <h3 className="text-base md:text-lg font-semibold text-gray-900">VIN autofill</h3>
          <p className="text-sm text-gray-600 mt-1">
            Unesite VIN broj vozila i automatski popunite osnovne podatke.
          </p>
        </>
      )}

      <div className={variant === 'hero' ? 'mt-6 flex flex-col gap-3' : 'mt-3 flex flex-col sm:flex-row gap-2'}>
        <input
          type="text"
          value={vin}
          onChange={(e) => setVin(e.target.value.toUpperCase())}
          placeholder="npr. WBA3A5C58CF123456"
          maxLength={17}
          className={
            variant === 'hero'
              ? 'w-full px-4 py-4 text-lg md:text-xl font-mono tracking-wider border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 uppercase'
              : 'w-full sm:flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase'
          }
        />
        <button
          type="button"
          onClick={handleDecode}
          disabled={isDisabled}
          className={
            variant === 'hero'
              ? 'inline-flex w-full items-center justify-center gap-2 px-6 py-4 bg-teal-600 text-white rounded-xl hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-base'
              : 'inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
          }
        >
          {loading ? 'Dekodiranje...' : 'Dekodiraj →'}
        </button>
      </div>

      {!hideManualHint && (
        <div className="mt-3">
          {onManualEntry ? (
            <button
              type="button"
              onClick={onManualEntry}
              className="mx-auto block text-xs md:text-sm text-gray-500 hover:text-gray-700 underline underline-offset-2"
            >
              Nemaš VIN? Unesi podatke ručno
            </button>
          ) : (
            <p className="text-xs text-gray-500">
              Možeš preskočiti ovaj korak i unijeti podatke ručno
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="mt-2 text-sm text-green-700" role="status">
          {success}
        </p>
      )}
    </section>
  );
}
