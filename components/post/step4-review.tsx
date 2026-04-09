'use client';

import { useState } from 'react';
import { MapPin, Phone, User, CarFront, BadgeDollarSign } from 'lucide-react';

interface Step4Data {
  // All data from previous steps
  make: string;
  model: string;
  year: number;
  price: number;
  city: string;
  mileage?: number;
  title: string;
  contact_name: string;
  contact_phone: string;
  description: string;
  images: File[];
}

interface Step4Props {
  data: Step4Data;
  onPublish: () => void;
  onBack: () => void;
  isPublishing: boolean;
}

export function Step4Review({ data, onPublish, onBack, isPublishing }: Step4Props) {
  const imageUrls = data.images.map((file) => URL.createObjectURL(file));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">Pregledajte oglas</h2>
        <p className="text-gray-600">Ovako će vaš oglas izgledati kupcima nakon objave.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 md:p-4 bg-gray-100">
          {imageUrls.map((url, index) => (
            <div
              key={index}
              className={`aspect-square rounded-lg overflow-hidden ${
                index === 0 ? 'col-span-2 row-span-2' : ''
              }`}
            >
              <img
                src={url}
                alt={`${data.title} - Image ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>

        <div className="p-5 md:p-7 space-y-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-6 border-b border-gray-100">
            <div className="min-w-0">
              <p className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-2.5 py-1 text-xs font-semibold mb-3">
                <CarFront className="w-3.5 h-3.5 mr-1.5" />
                Istaknuti oglas
              </p>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 break-words">
                {data.title}
              </h1>
              <p className="text-gray-500 mt-2">{data.make} {data.model} • {data.year}</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-2xl font-bold text-emerald-700">
              <BadgeDollarSign className="w-6 h-6" />
              {data.price.toLocaleString()} BAM
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Marka</p>
              <p className="font-semibold text-gray-900">{data.make}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Model</p>
              <p className="font-semibold text-gray-900">{data.model}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Godište</p>
              <p className="font-semibold text-gray-900">{data.year}</p>
            </div>
            {data.mileage && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs text-gray-500 mb-1">Kilometraža</p>
                <p className="font-semibold text-gray-900">{data.mileage.toLocaleString()} km</p>
              </div>
            )}
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500 mb-1">Lokacija</p>
              <p className="font-semibold text-gray-900">{data.city}</p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 md:p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Opis</h3>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{data.description}</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 md:p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Kontakt prodavača</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 text-gray-700">
                <User className="w-5 h-5 text-gray-400" />
                <span>{data.contact_name}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-gray-400" />
                <a
                  href={`tel:${data.contact_phone}`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  {data.contact_phone}
                </a>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <MapPin className="w-5 h-5 text-gray-400" />
                <span>{data.city}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Important Notice */}
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h4 className="font-medium text-yellow-900 mb-2">⚠️ Prije objave:</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• Provjerite tačnost svih informacija</li>
          <li>• Uvjerite se da su fotografije jasne i prikazuju vozilo pravilno</li>
          <li>• Vaši kontakt podaci bit će vidljivi potencijalnim kupcima</li>
          <li>• Oglas možete urediti ili obrisati u bilo kom trenutku iz &quot;Moji oglasi&quot;</li>
        </ul>
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <button
          type="button"
          onClick={onBack}
          disabled={isPublishing}
          className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Nazad na uređivanje
        </button>
        <button
          type="button"
          onClick={onPublish}
          disabled={isPublishing}
          className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isPublishing ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Objavljujem...
            </>
          ) : (
            '✓ Objavi oglas'
          )}
        </button>
      </div>
    </div>
  );
}
