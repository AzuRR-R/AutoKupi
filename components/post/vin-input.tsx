'use client';

import { useMemo, useState } from 'react';
import { decodeVinAction, type VinDecodedPatch } from '@/app/actions/vin';

interface VinInputProps {
  onDecoded: (patch: VinDecodedPatch) => void;
}

export function VinInput({ onDecoded }: VinInputProps) {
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
    setSuccess('Podaci uspješno učitani — provjeri i dopuni po potrebi');
    setLoading(false);
  };

  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 md:p-5">
      <h3 className="text-base md:text-lg font-semibold text-gray-900">VIN autofill</h3>
      <p className="text-sm text-gray-600 mt-1">
        Unesite VIN broj vozila i automatski popunite osnovne podatke.
      </p>

      <div className="mt-3 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={vin}
          onChange={(e) => setVin(e.target.value.toUpperCase())}
          placeholder="npr. WBA3A5C58CF123456"
          maxLength={17}
          className="w-full sm:flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase"
        />
        <button
          type="button"
          onClick={handleDecode}
          disabled={isDisabled}
          className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Dekodiranje...' : 'Decode'}
        </button>
      </div>

      <p className="text-xs text-gray-500 mt-2">
        Možeš preskočiti ovaj korak i unijeti podatke ručno
      </p>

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
