'use client';

import { useState } from 'react';

interface Step2Data {
  description: string;
}

interface Step2Props {
  data: Step2Data;
  onChange: (data: Step2Data) => void;
  onNext?: () => void;
  onBack?: () => void;
  hideNavigation?: boolean;
}

const MIN_CHARS = 30;
const MAX_CHARS = 2000;

export function Step2Description({
  data,
  onChange,
  onNext,
  onBack,
  hideNavigation = false,
}: Step2Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.description || data.description.trim().length < MIN_CHARS) {
      newErrors.description = `Opis mora imati najmanje ${MIN_CHARS} karaktera`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      onNext?.();
    }
  };

  const handleChange = (value: string) => {
    onChange({ description: value });
    if (errors.description) {
      setErrors({ ...errors, description: '' });
    }
  };

  const charCount = data.description?.length || 0;
  const isValid = charCount >= MIN_CHARS;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Opišite vaše vozilo</h2>
        <p className="text-gray-600">
          Navedite detalje koji će pomoći kupcima da donesu odluku
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Opis <span className="text-red-500">*</span>
        </label>
        
        <textarea
          value={data.description}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Napišite o stanju vozila, historiji servisa, opremi, tipu motora, registraciji, razlogu prodaje, itd.&#10;&#10;Primjer:&#10;Dobro održavan Audi A4 u odličnom stanju. Dostupna kompletna historija servisa. Nedavno servisirano, nove gume i kočnice. Vozilo nepušača. Registrovan do decembra 2024. Prodajem zbog nabavke novog vozila."
          rows={12}
          maxLength={MAX_CHARS}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
            errors.description ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        
        <div className="flex justify-between items-center mt-2">
          <div>
            {errors.description && (
              <p className="text-red-500 text-sm">{errors.description}</p>
            )}
          </div>
          <p className={`text-sm ${isValid ? 'text-green-600' : 'text-gray-500'}`}>
            {charCount} / {MAX_CHARS} karaktera
            {charCount < MIN_CHARS && ` (minimum ${MIN_CHARS})`}
          </p>
        </div>

        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">💡 Savjeti za dobar opis:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Navedite stanje vozila i nedavno obavljeno održavanje</li>
            <li>• Uključite historiju servisa i status registracije</li>
            <li>• Opišite tip motora, potrošnju goriva i opremu</li>
            <li>• Budite iskreni o eventualnim nedostacima ili oštećenjima</li>
            <li>• Objasnite razlog prodaje</li>
            <li>• Navedite da li posjedujete originalnu dokumentaciju</li>
          </ul>
        </div>
      </div>

      {/* Coming Soon: Auto-generate */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-gray-900">✨ AI Generator opisa</h4>
            <p className="text-sm text-gray-600 mt-1">
              Neka AI napiše profesionalni opis umjesto vas
            </p>
          </div>
          <button
            type="button"
            disabled
            className="px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
          >
            Uskoro
          </button>
        </div>
      </div>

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
            Dalje: Fotografije
          </button>
        </div>
      )}
    </div>
  );
}
