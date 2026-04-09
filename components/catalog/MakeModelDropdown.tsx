'use client';

/**
 * components/catalog/MakeModelDropdown.tsx
 *
 * Cascading Proizvođač (Make) → Model dropdown.
 * Data comes from /api/makes and /api/models?make_id=.
 *
 * Features:
 *  - Fetches makes on mount
 *  - Fetches models when make is selected (lazy)
 *  - Resets model selection when make changes
 *  - Loading states on both dropdowns
 *  - Client-side search filter when list > 10 items
 *  - Fully controlled (value + onChange props)
 *
 * Props:
 *  makeId / onMakeChange(id, name, slug)
 *  modelId / onModelChange(id, name, slug)
 *  disabled
 *  className
 *  makeLabel / modelLabel  (override default labels)
 *  makeError / modelError  (validation error messages)
 *  showSearch              (show search input when list > threshold, default true)
 */

import { useState, useEffect, useCallback, useId } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CatalogEntry {
  id: string;
  name: string;
  slug: string;
}

export interface MakeModelDropdownProps {
  /** Controlled make UUID */
  makeId?: string;
  /** Controlled model UUID */
  modelId?: string;
  onMakeChange?: (id: string, name: string, slug: string) => void;
  onModelChange?: (id: string, name: string, slug: string) => void;
  disabled?: boolean;
  className?: string;
  makeLabel?: string;
  modelLabel?: string;
  makeError?: string;
  modelError?: string;
  /** Show search input when list length exceeds this threshold (default: 10) */
  searchThreshold?: number;
}

// ── Shared styles ─────────────────────────────────────────────────────────────

const selectCls = (hasError?: string) =>
  [
    'w-full px-3 py-2.5 border rounded-lg text-sm bg-white',
    'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    hasError ? 'border-red-500' : 'border-gray-300',
  ].join(' ');

const searchCls =
  'w-full px-3 py-1.5 mb-1 border border-gray-200 rounded-lg text-sm ' +
  'focus:outline-none focus:ring-1 focus:ring-blue-400 placeholder-gray-400';

// ── Component ─────────────────────────────────────────────────────────────────

export function MakeModelDropdown({
  makeId = '',
  modelId = '',
  onMakeChange,
  onModelChange,
  disabled = false,
  className = '',
  makeLabel = 'Proizvođač',
  modelLabel = 'Model',
  makeError,
  modelError,
  searchThreshold = 10,
}: MakeModelDropdownProps) {
  const uid = useId();

  // ── State ──────────────────────────────────────────────────────────────────
  const [makes, setMakes] = useState<CatalogEntry[]>([]);
  const [models, setModels] = useState<CatalogEntry[]>([]);

  const [loadingMakes, setLoadingMakes] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);

  const [makeSearch, setMakeSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');

  // ── Fetch makes on mount ───────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadingMakes(true);
      try {
        const res = await fetch('/api/makes');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setMakes(json.makes ?? []);
      } catch (err) {
        console.error('[MakeModelDropdown] Failed to load makes:', err);
        if (!cancelled) setMakes([]);
      } finally {
        if (!cancelled) setLoadingMakes(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  // ── Fetch models when makeId changes ──────────────────────────────────────
  const fetchModels = useCallback(async (id: string) => {
    if (!id) {
      setModels([]);
      return;
    }

    setLoadingModels(true);
    setModelSearch('');

    try {
      const res = await fetch(`/api/models?make_id=${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setModels(json.models ?? []);
    } catch (err) {
      console.error('[MakeModelDropdown] Failed to load models:', err);
      setModels([]);
    } finally {
      setLoadingModels(false);
    }
  }, []);

  useEffect(() => {
    fetchModels(makeId);
  }, [makeId, fetchModels]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleMakeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const make = makes.find((m) => m.id === selectedId);

    // Reset model when make changes
    onModelChange?.('', '', '');
    setModels([]);
    setModelSearch('');

    if (make) {
      onMakeChange?.(make.id, make.name, make.slug);
    } else {
      onMakeChange?.('', '', '');
    }
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const model = models.find((m) => m.id === selectedId);

    if (model) {
      onModelChange?.(model.id, model.name, model.slug);
    } else {
      onModelChange?.('', '', '');
    }
  };

  // ── Filtered lists ─────────────────────────────────────────────────────────

  const filteredMakes = makeSearch.trim()
    ? makes.filter((m) =>
        m.name.toLowerCase().includes(makeSearch.toLowerCase()),
      )
    : makes;

  const filteredModels = modelSearch.trim()
    ? models.filter((m) =>
        m.name.toLowerCase().includes(modelSearch.toLowerCase()),
      )
    : models;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={`space-y-4 ${className}`}>
      {/* ── Make dropdown ──────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor={`${uid}-make`}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {makeLabel} <span className="text-red-500">*</span>
        </label>

        {/* Search input — shown when list is large */}
        {makes.length > searchThreshold && (
          <input
            type="text"
            value={makeSearch}
            onChange={(e) => setMakeSearch(e.target.value)}
            placeholder={`Pretraži ${makeLabel.toLowerCase()}…`}
            className={searchCls}
            disabled={disabled || loadingMakes}
            aria-label={`Pretraži ${makeLabel}`}
          />
        )}

        <select
          id={`${uid}-make`}
          value={makeId}
          onChange={handleMakeChange}
          disabled={disabled || loadingMakes}
          className={selectCls(makeError)}
          aria-invalid={!!makeError}
          aria-describedby={makeError ? `${uid}-make-error` : undefined}
        >
          <option value="">
            {loadingMakes ? 'Učitavanje…' : `Odaberite ${makeLabel.toLowerCase()}`}
          </option>
          {filteredMakes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {makeError && (
          <p id={`${uid}-make-error`} className="text-red-500 text-sm mt-1">
            {makeError}
          </p>
        )}
      </div>

      {/* ── Model dropdown ─────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor={`${uid}-model`}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {modelLabel} <span className="text-red-500">*</span>
        </label>

        {/* Search input — shown when list is large */}
        {models.length > searchThreshold && (
          <input
            type="text"
            value={modelSearch}
            onChange={(e) => setModelSearch(e.target.value)}
            placeholder={`Pretraži ${modelLabel.toLowerCase()}…`}
            className={searchCls}
            disabled={disabled || !makeId || loadingModels}
            aria-label={`Pretraži ${modelLabel}`}
          />
        )}

        <select
          id={`${uid}-model`}
          value={modelId}
          onChange={handleModelChange}
          disabled={disabled || !makeId || loadingModels}
          className={selectCls(modelError)}
          aria-invalid={!!modelError}
          aria-describedby={modelError ? `${uid}-model-error` : undefined}
        >
          <option value="">
            {!makeId
              ? `Prvo odaberite ${makeLabel.toLowerCase()}`
              : loadingModels
              ? 'Učitavanje…'
              : filteredModels.length === 0
              ? 'Nema modela'
              : `Odaberite ${modelLabel.toLowerCase()}`}
          </option>
          {filteredModels.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {modelError && (
          <p id={`${uid}-model-error`} className="text-red-500 text-sm mt-1">
            {modelError}
          </p>
        )}

        {/* Info: no models found */}
        {makeId && !loadingModels && models.length === 0 && (
          <p className="text-xs text-gray-500 mt-1">
            Nema modela za odabranu marku u katalogu.
          </p>
        )}
      </div>
    </div>
  );
}
