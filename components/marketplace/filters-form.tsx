'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState, useTransition } from 'react';
import { CatalogMakeModelPicker } from '@/components/catalog/CatalogMakeModelPicker';
import { FUEL_LABELS, TRANSMISSION_LABELS } from '@/types/database';
import type { CarFuel, CarTransmission } from '@/types/database';

export function FiltersForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // ── State initialised from URL params ─────────────────────────────────────
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [minYear, setMinYear] = useState(searchParams.get('minYear') || '');
  const [maxYear, setMaxYear] = useState(searchParams.get('maxYear') || '');
  const [make, setMake] = useState(searchParams.get('make') || '');
  const [selectedModels, setSelectedModels] = useState<string[]>(
    (searchParams.get('models') || '')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean),
  );
  const [hasVideo, setHasVideo] = useState(searchParams.get('hasVideo') === '1');
  const [fuel, setFuel] = useState<CarFuel | ''>(
    (searchParams.get('fuel') as CarFuel) || '',
  );
  const [transmission, setTransmission] = useState<CarTransmission | ''>(
    (searchParams.get('transmission') as CarTransmission) || '',
  );

  const cities = [
    'Sarajevo', 'Banja Luka', 'Tuzla', 'Mostar', 'Zenica',
    'Lukavac', 'Bijeljina', 'Brčko',
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => (currentYear - i).toString());

  // ── Apply filters ──────────────────────────────────────────────────────────

  const handleApplyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    const setOrDelete = (key: string, value: string) => {
      if (value) params.set(key, value);
      else params.delete(key);
    };

    setOrDelete('minPrice', minPrice);
    setOrDelete('maxPrice', maxPrice);
    setOrDelete('minYear', minYear);
    setOrDelete('maxYear', maxYear);
    setOrDelete('city', city);
    setOrDelete('make', make);
    if (selectedModels.length > 0) params.set('models', selectedModels.join(','));
    else params.delete('models');
    params.delete('model');
    params.delete('variant');
    params.delete('variant_id');
    setOrDelete('fuel', fuel);
    setOrDelete('transmission', transmission);

    if (hasVideo) params.set('hasVideo', '1');
    else params.delete('hasVideo');

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  };

  const handleClearFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setCity('');
    setMinYear('');
    setMaxYear('');
    setMake('');
    setSelectedModels([]);
    setHasVideo(false);
    setFuel('');
    setTransmission('');

    const params = new URLSearchParams();
    const searchQuery = searchParams.get('q');
    if (searchQuery) params.set('q', searchQuery);

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  };


  // ── Shared select class ────────────────────────────────────────────────────

  const selectCls =
    'w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm bg-white disabled:opacity-50';

  const handleMakeChange = useCallback((name: string) => {
    setMake(name);
    setSelectedModels([]);
  }, []);

  const handleModelsChange = useCallback(
    (models: { name: string }[]) => {
      setSelectedModels(models.map((m) => m.name));
    },
    [],
  );

  const noopModelChange = useCallback(() => {}, []);
  const noopVariantChange = useCallback(() => {}, []);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Make (catalog picker only) ─────────────────────────────────────── */}
      <CatalogMakeModelPicker
        makeValue={make}
        modelValue=""
        modelValues={selectedModels}
        variantValue=""
        onMakeChange={handleMakeChange}
        onModelChange={noopModelChange}
        onModelsChange={handleModelsChange}
        onVariantChange={noopVariantChange}
        showVariants={false}
        multiModel={true}
        disabled={isPending}
        className="[&_label]:text-sm [&_label]:font-semibold [&_label]:text-gray-900 [&_select]:rounded-xl [&_select]:py-2.5 [&_input]:rounded-xl [&_input]:py-1.5"
      />

      {/* ── Price Range ───────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Cijena (BAM)
        </label>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            placeholder="Od"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm disabled:opacity-50"
            disabled={isPending}
          />
          <span className="text-gray-400">—</span>
          <input
            type="number"
            placeholder="Do"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm disabled:opacity-50"
            disabled={isPending}
          />
        </div>
      </div>

      {/* ── Year Range ────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Godište
        </label>
        <div className="flex gap-2 items-center">
          <select
            value={minYear}
            onChange={(e) => setMinYear(e.target.value)}
            className={selectCls}
            disabled={isPending}
          >
            <option value="">Od</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <span className="text-gray-400">—</span>
          <select
            value={maxYear}
            onChange={(e) => setMaxYear(e.target.value)}
            className={selectCls}
            disabled={isPending}
          >
            <option value="">Do</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Fuel ─────────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Gorivo
        </label>
        <select
          value={fuel}
          onChange={(e) => setFuel(e.target.value as CarFuel | '')}
          className={selectCls}
          disabled={isPending}
        >
          <option value="">Sva goriva</option>
          {(Object.entries(FUEL_LABELS) as [CarFuel, string][]).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </div>

      {/* ── Transmission ─────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Mjenjač
        </label>
        <select
          value={transmission}
          onChange={(e) => setTransmission(e.target.value as CarTransmission | '')}
          className={selectCls}
          disabled={isPending}
        >
          <option value="">Svi mjenjači</option>
          {(Object.entries(TRANSMISSION_LABELS) as [CarTransmission, string][]).map(
            ([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ),
          )}
        </select>
      </div>

      {/* ── City ─────────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Grad
        </label>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className={selectCls}
          disabled={isPending}
        >
          <option value="">Svi gradovi</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* ── Has Video ────────────────────────────────────────────────────── */}
      <div className="pt-2">
        <label className="flex items-center gap-2.5 cursor-pointer group">
          <input
            type="checkbox"
            checked={hasVideo}
            onChange={(e) => setHasVideo(e.target.checked)}
            className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer"
            disabled={isPending}
          />
          <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
            Samo sa videom
          </span>
        </label>
      </div>

      {/* ── Action Buttons ────────────────────────────────────────────────── */}
      <div className="space-y-2 pt-5 border-t border-gray-200">
        <button
          onClick={handleApplyFilters}
          disabled={isPending}
          className="w-full px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {isPending ? 'Primjenjujem...' : 'Primijeni filtere'}
        </button>
        <button
          onClick={handleClearFilters}
          disabled={isPending}
          className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Očisti filtere
        </button>
      </div>
    </div>
  );
}
