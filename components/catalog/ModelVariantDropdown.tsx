'use client';

/**
 * components/catalog/ModelVariantDropdown.tsx
 *
 * Custom dropdown for model groups and variants in a single menu.
 * 
 * Features:
 * - Shows model groups as parent rows
 * - Shows variants indented under their parent groups
 * - Allows selecting either a parent group (meaning "all variants") or a specific variant
 * - Supports keyboard navigation and accessibility
 * - Fetches variants for model groups when needed
 * - Supports search filtering
 * 
 * Usage:
 * ```tsx
 * <ModelVariantDropdown
 *   models={models}
 *   selectedModelId={selectedModelId}
 *   selectedVariantId={selectedVariantId}
 *   onModelSelect={(model) => { ... }}
 *   onVariantSelect={(model, variant) => { ... }}
 *   disabled={disabled}
 *   error={modelError}
 * />
 * ```
 */

import { useState, useEffect, useRef, useId } from 'react';
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CatalogItem {
  id: string;
  name: string;
  slug: string;
}

export interface ModelVariantDropdownProps {
  /** List of model groups */
  models: CatalogItem[];
  /** Selected model group ID */
  selectedModelId?: string;
  /** Selected variant ID */
  selectedVariantId?: string;
  /** Called when a model group is selected */
  onModelSelect: (model: CatalogItem) => void;
  /** Called when a variant is selected */
  onVariantSelect: (model: CatalogItem, variant: CatalogItem | null) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Error message */
  error?: string;
  /** Loading state */
  loading?: boolean;
  /** Label text */
  label?: string;
  /** Placeholder text when no selection */
  placeholder?: string;
  /** Show search input when list length exceeds this threshold */
  searchThreshold?: number;
  /** Class name for the container */
  className?: string;
  /** Whether to show variants (default: true) */
  showVariants?: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ModelVariantDropdown({
  models,
  selectedModelId = '',
  selectedVariantId = '',
  onModelSelect,
  onVariantSelect,
  disabled = false,
  error,
  loading = false,
  label = 'Model / Serija',
  placeholder = 'Odaberite model',
  searchThreshold = 10,
  className = '',
  showVariants = true,
}: ModelVariantDropdownProps) {
  const uid = useId();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── State ──────────────────────────────────────────────────────────────────
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [variants, setVariants] = useState<Record<string, CatalogItem[]>>({});
  const [loadingVariants, setLoadingVariants] = useState<Set<string>>(new Set());

  // ── Find selected model and variant ──────────────────────────────────────
  const selectedModel = models.find(m => m.id === selectedModelId);
  const selectedVariant = selectedVariantId 
    ? (variants[selectedModelId] || []).find(v => v.id === selectedVariantId)
    : null;

  // ── Display value ─────────────────────────────────────────────────────────
  const displayValue = selectedVariant 
    ? selectedVariant.name 
    : selectedModel 
      ? `${selectedModel.name} (Svi)` 
      : '';

  // ── Close dropdown when clicking outside ─────────────────────────────────
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // ── Focus search input when dropdown opens ────────────────────────────────
  useEffect(() => {
    if (isOpen && searchInputRef.current && models.length >= searchThreshold) {
      searchInputRef.current.focus();
    }
  }, [isOpen, models.length, searchThreshold]);

  // ── Fetch variants for a model group ─────────────────────────────────────
  const fetchVariants = async (modelId: string) => {
    if (variants[modelId] || loadingVariants.has(modelId)) return;
    
    setLoadingVariants(prev => new Set(prev).add(modelId));
    
    try {
      const res = await fetch(`/api/catalog/variants?model_id=${encodeURIComponent(modelId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      
      const data = await res.json();
      setVariants(prev => ({
        ...prev,
        [modelId]: data.variants || []
      }));
    } catch (error) {
      console.error(`Failed to fetch variants for model ${modelId}:`, error);
      setVariants(prev => ({
        ...prev,
        [modelId]: []
      }));
    } finally {
      setLoadingVariants(prev => {
        const next = new Set(prev);
        next.delete(modelId);
        return next;
      });
    }
  };

  // ── Toggle group expansion ─────────────────────────────────────────────────
  const toggleGroup = (modelId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    
    if (!showVariants) return; // Don't expand if variants are disabled
    
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(modelId)) {
        next.delete(modelId);
      } else {
        next.add(modelId);
        // Fetch variants if not already loaded
        fetchVariants(modelId);
      }
      return next;
    });
  };

  // ── Select a model group ────────────────────────────────────────────────────
  const selectModel = (model: CatalogItem) => {
    onModelSelect(model);
    onVariantSelect(model, null);
    setIsOpen(false);
    setSearch('');
  };

  // ── Select a variant ───────────────────────────────────────────────────────
  const selectVariant = (model: CatalogItem, variant: CatalogItem) => {
    onModelSelect(model);
    onVariantSelect(model, variant);
    setIsOpen(false);
    setSearch('');
  };

  // ── Filter models and variants by search ─────────────────────────────────
  const filteredModels = search.trim()
    ? models.filter(model => {
        // Check if model name matches
        const modelMatches = model.name.toLowerCase().includes(search.toLowerCase());
        
        // Check if any variant matches
        const variantMatches = (variants[model.id] || []).some(
          variant => variant.name.toLowerCase().includes(search.toLowerCase())
        );
        
        return modelMatches || variantMatches;
      })
    : models;

  // ── Keyboard handlers ────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Escape':
        setIsOpen(false);
        break;
      case 'ArrowDown':
        if (!isOpen) {
          setIsOpen(true);
          e.preventDefault();
        }
        break;
      case 'Enter':
      case ' ':
        if (!isOpen) {
          setIsOpen(true);
          e.preventDefault();
        }
        break;
    }
  };

  // ── Clear selection ─────────────────────────────────────────────────────
  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onModelSelect({ id: '', name: '', slug: '' });
    onVariantSelect({ id: '', name: '', slug: '' }, null);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={`relative ${className}`}>
      <label 
        htmlFor={`${uid}-dropdown`}
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        {label} <span className="text-red-500">*</span>
      </label>
      
      {/* Dropdown trigger button */}
      <button
        id={`${uid}-dropdown`}
        type="button"
        className={`w-full px-3 py-2 border rounded-lg text-sm bg-white flex items-center justify-between
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          disabled:opacity-50 disabled:cursor-not-allowed
          ${error ? 'border-red-500' : 'border-gray-300'}
          ${isOpen ? 'ring-2 ring-blue-500 border-transparent' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${uid}-dropdown`}
        aria-invalid={!!error}
        aria-describedby={error ? `${uid}-error` : undefined}
      >
        <span className={`truncate ${!displayValue ? 'text-gray-400' : ''}`}>
          {loading ? 'Učitavanje...' : displayValue || placeholder}
        </span>
        <div className="flex items-center">
          {displayValue && (
            <button
              type="button"
              className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none"
              onClick={clearSelection}
              aria-label="Poništi odabir"
            >
              <X size={16} />
            </button>
          )}
          <ChevronDown size={18} className="text-gray-400 ml-1" />
        </div>
      </button>
      
      {/* Error message */}
      {error && (
        <p id={`${uid}-error`} className="text-red-500 text-sm mt-1">
          {error}
        </p>
      )}
      
      {/* Dropdown panel */}
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden"
        >
          {/* Search input */}
          {models.length >= searchThreshold && (
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search size={16} className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pretraži modele..."
                  className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-md
                    focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
              </div>
            </div>
          )}
          
          {/* Empty state */}
          {filteredModels.length === 0 && (
            <div className="p-3 text-sm text-gray-500 text-center">
              {search.trim() ? 'Nema rezultata za pretragu' : 'Nema dostupnih modela'}
            </div>
          )}
          
          {/* Model and variant list */}
          <ul 
            className="max-h-60 overflow-y-auto py-1"
            role="listbox"
            aria-labelledby={`${uid}-dropdown`}
          >
            {filteredModels.map(model => {
              const isModelSelected = model.id === selectedModelId && !selectedVariantId;
              const isGroupExpanded = expandedGroups.has(model.id);
              const modelVariants = variants[model.id] || [];
              const isLoading = loadingVariants.has(model.id);
              
              return (
                <li key={model.id} className="relative">
                  {/* Model group row */}
                  <div
                    className={`flex items-center px-3 py-2 cursor-pointer text-sm
                      ${isModelSelected ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-50'}`}
                    onClick={() => selectModel(model)}
                    role="option"
                    aria-selected={isModelSelected}
                  >
                    {/* Expand/collapse button (only when showVariants is true) */}
                    {showVariants && (
                      <button
                        type="button"
                        className="p-1 mr-1 text-gray-400 hover:text-gray-600 focus:outline-none"
                        onClick={(e) => toggleGroup(model.id, e)}
                        aria-label={isGroupExpanded ? 'Sakrij varijante' : 'Prikaži varijante'}
                      >
                        {isGroupExpanded ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                      </button>
                    )}
                    
                    {/* Model name */}
                    <span className="flex-1 truncate">
                      {model.name} <span className="text-gray-500 font-normal">(Svi)</span>
                    </span>
                  </div>
                  
                  {/* Variants (when expanded and showVariants is true) */}
                  {showVariants && isGroupExpanded && (
                    <ul className="pl-8 border-l border-gray-100 ml-4 mb-1">
                      {isLoading ? (
                        <li className="py-1.5 px-3 text-sm text-gray-400">
                          Učitavanje...
                        </li>
                      ) : modelVariants.length === 0 ? (
                        <li className="py-1.5 px-3 text-sm text-gray-400">
                          Nema varijanti
                        </li>
                      ) : (
                        modelVariants
                          .filter(variant => 
                            !search.trim() || 
                            variant.name.toLowerCase().includes(search.toLowerCase())
                          )
                          .map(variant => {
                            const isVariantSelected = variant.id === selectedVariantId;
                            
                            return (
                              <li 
                                key={variant.id}
                                className={`py-1.5 px-3 cursor-pointer text-sm
                                  ${isVariantSelected ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-50'}`}
                                onClick={() => selectVariant(model, variant)}
                                role="option"
                                aria-selected={isVariantSelected}
                              >
                                {variant.name}
                              </li>
                            );
                          })
                      )}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
