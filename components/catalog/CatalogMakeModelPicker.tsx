'use client';

/**
 * components/catalog/CatalogMakeModelPicker.tsx
 *
 * Single drill-down dropdown: Marka → Model → Varijanta inside ONE panel.
 *
 * Panel modes:
 *   'make'    — list of all makes
 *   'group'   — list of model groups for selected make  (← back to make)
 *   'variant' — list of variants for selected group     (← back to group)
 *
 * Trigger label:
 *   nothing selected  → "Marka, Model, Varijanta"
 *   make only         → "<MAKE>"
 *   make + group      → "<MAKE> / <GROUP>"
 *   make + group + v  → "<MAKE> / <GROUP> / <VARIANT>"
 *
 * Public props are backward-compatible with step1-basic-info.tsx and
 * filters-form.tsx — no changes needed in consumers.
 *
 * APIs used:
 *   GET /api/catalog/makes
 *   GET /api/catalog/models?make_id=<uuid>
 *   GET /api/catalog/variants?model_id=<uuid>
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useId,
} from 'react';
import { ChevronDown, ChevronLeft, Search, X, Check } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

/** Minimal catalog row shape returned by all three API endpoints. */
export interface CatalogItem {
  id: string;
  name: string;
  slug: string;
}

/** Convenience re-export used by some consumers. */
export interface CatalogPickerSelection {
  name: string;
  slug: string;
  id: string;
}

export interface CatalogMakeModelPickerProps {
  // ── Controlled display values ─────────────────────────────────────────────
  makeValue: string;
  modelValue: string;
  variantValue?: string;
  modelValues?: string[];

  // ── Change callbacks — each receives (name, slug, id) ────────────────────
  onMakeChange: (name: string, slug: string, id: string) => void;
  onModelChange: (name: string, slug: string, id: string) => void;
  onModelsChange?: (models: CatalogPickerSelection[]) => void;
  onVariantChange?: (name: string, slug: string, id: string) => void;

  // ── Options ───────────────────────────────────────────────────────────────
  disabled?: boolean;
  className?: string;
  /** When false, panel closes after group selection (no variant step). Default: true */
  showVariants?: boolean;
  /** Enable multi-select checkboxes for model selection. Default: false */
  multiModel?: boolean;
  /** Validation error messages */
  makeError?: string;
  modelError?: string;
  /** Optional label rendered above the trigger. Default: none */
  label?: string;
  /** Show required asterisk next to label. Default: false */
  required?: boolean;
}

type PanelMode = 'make' | 'group' | 'variant';

// ── Diacritics-insensitive search helper ──────────────────────────────────────

/**
 * Strips diacritics, collapses spaces/dashes, lowercases.
 * Handles: č→c, ć→c, š→s, đ→d, ž→z (and all other combining marks).
 */
function normalizeStr(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip combining diacritical marks
    .replace(/[-\s]+/g, ' ')
    .toLowerCase()
    .trim();
}

function matchesSearch(name: string, query: string): boolean {
  if (!query.trim()) return true;
  return normalizeStr(name).includes(normalizeStr(query));
}

// ── Component ─────────────────────────────────────────────────────────────────

export function CatalogMakeModelPicker({
  makeValue,
  modelValue,
  variantValue = '',
  onMakeChange,
  onModelChange,
  onVariantChange,
  disabled = false,
  className = '',
  showVariants = true,
  modelValues = [],
  onModelsChange,
  multiModel = false,
  makeError,
  modelError,
  label,
  required = false,
}: CatalogMakeModelPickerProps) {
  const uid = useId();

  // ── DOM refs ───────────────────────────────────────────────────────────────
  /** Outer container — used for click-outside detection. */
  const containerRef = useRef<HTMLDivElement>(null);
  /** Search input inside the panel. */
  const searchRef = useRef<HTMLInputElement>(null);
  /** Scrollable list inside the panel. */
  const listRef = useRef<HTMLUListElement>(null);

  // ── In-memory caches (survive re-renders, reset on unmount) ───────────────
  const groupsCache = useRef<Map<string, CatalogItem[]>>(new Map());
  const variantsCache = useRef<Map<string, CatalogItem[]>>(new Map());

  // ── Fetch abort controllers ────────────────────────────────────────────────
  const groupsAbortRef = useRef<AbortController | null>(null);
  const variantsAbortRef = useRef<AbortController | null>(null);

  // ── Auto-highlight sentinels ───────────────────────────────────────────────
  /**
   * Set to true just before fetchGroups() is called after a make selection.
   * The groups-load effect reads this to know it should highlight index 0.
   */
  const awaitingGroupsRef = useRef(false);
  /**
   * Set to true just before fetchVariants() is called after a group selection.
   * The variants-load effect reads this to know it should highlight index 0.
   */
  const awaitingVariantsRef = useRef(false);

  // ── Panel state ────────────────────────────────────────────────────────────
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<PanelMode>('make');
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  // ── Data lists ─────────────────────────────────────────────────────────────
  const [makes, setMakes] = useState<CatalogItem[]>([]);
  const [groups, setGroups] = useState<CatalogItem[]>([]);
  const [variants, setVariants] = useState<CatalogItem[]>([]);

  // ── Loading flags ──────────────────────────────────────────────────────────
  const [loadingMakes, setLoadingMakes] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [loadingVariants, setLoadingVariants] = useState(false);

  // ── Internal selected items (derived from props + loaded lists) ───────────
  const [selectedMake, setSelectedMake] = useState<CatalogItem | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<CatalogItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<CatalogItem | null>(null);
  const [selectedGroups, setSelectedGroups] = useState<CatalogItem[]>([]);

  // ── Fetch makes on mount ───────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setLoadingMakes(true);

    fetch('/api/catalog/makes')
      .then((r) => r.json())
      .then((data: { makes: CatalogItem[] }) => {
        if (!cancelled) setMakes(data.makes ?? []);
      })
      .catch(() => {
        if (!cancelled) setMakes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMakes(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Sync selectedMake when makeValue or makes list changes ────────────────
  useEffect(() => {
    if (!makeValue) {
      setSelectedMake(null);
      return;
    }
    const found = makes.find((m) => m.name === makeValue);
    if (found) setSelectedMake(found);
  }, [makeValue, makes]);

  // ── Sync selectedGroup when modelValue or groups list changes ─────────────
  useEffect(() => {
    if (!modelValue) {
      setSelectedGroup(null);
      return;
    }
    const found = groups.find((g) => g.name === modelValue);
    if (found) setSelectedGroup(found);
  }, [modelValue, groups]);

  // ── Sync selectedGroups when modelValues or groups list changes ────────────
  useEffect(() => {
    if (!multiModel) {
      setSelectedGroups((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const picked = groups.filter((g) => modelValues.includes(g.name));
    setSelectedGroups((prev) => {
      const prevIds = prev.map((g) => g.id).join(',');
      const nextIds = picked.map((g) => g.id).join(',');
      return prevIds === nextIds ? prev : picked;
    });
  }, [multiModel, modelValues, groups]);

  // ── Sync selectedVariant when variantValue or variants list changes ────────
  useEffect(() => {
    if (!variantValue) {
      setSelectedVariant(null);
      return;
    }
    const found = variants.find((v) => v.name === variantValue);
    if (found) setSelectedVariant(found);
  }, [variantValue, variants]);

  // ── Fetch groups for a make (with cache + AbortController) ────────────────
  const fetchGroups = useCallback(async (makeId: string) => {
    if (!makeId) {
      setGroups([]);
      return;
    }

    // Serve from cache instantly — no loading flash
    if (groupsCache.current.has(makeId)) {
      setGroups(groupsCache.current.get(makeId)!);
      return;
    }

    // Cancel any in-flight request
    groupsAbortRef.current?.abort();
    const ctrl = new AbortController();
    groupsAbortRef.current = ctrl;

    setLoadingGroups(true);
    setGroups([]); // clear immediately — never show stale data

    try {
      const res = await fetch(
        `/api/catalog/models?make_id=${encodeURIComponent(makeId)}`,
        { signal: ctrl.signal },
      );
      const data: { models: CatalogItem[] } = await res.json();
      const result = data.models ?? [];
      groupsCache.current.set(makeId, result);
      setGroups(result);
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setGroups([]);
      }
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  // ── Fetch variants for a group (with cache + AbortController) ─────────────
  const fetchVariants = useCallback(async (groupId: string) => {
    if (!groupId) {
      setVariants([]);
      return;
    }

    // Serve from cache instantly
    if (variantsCache.current.has(groupId)) {
      setVariants(variantsCache.current.get(groupId)!);
      return;
    }

    // Cancel any in-flight request
    variantsAbortRef.current?.abort();
    const ctrl = new AbortController();
    variantsAbortRef.current = ctrl;

    setLoadingVariants(true);
    setVariants([]); // clear immediately

    try {
      const res = await fetch(
        `/api/catalog/variants?group_id=${encodeURIComponent(groupId)}`,
        { signal: ctrl.signal },
      );
      const data: { variants: CatalogItem[] } = await res.json();
      const result = data.variants ?? [];
      variantsCache.current.set(groupId, result);
      setVariants(result);
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setVariants([]);
      }
    } finally {
      setLoadingVariants(false);
    }
  }, []);

  // ── Eager fetch groups when makeValue is pre-populated ────────────────────
  // Ensures "Make / Model" trigger label renders on mount (edit mode, URL
  // restore) without requiring the user to open the panel first.
  // fetchGroups is cache-aware — no extra network call if already cached.
  useEffect(() => {
    if (!makeValue || makes.length === 0) return;
    const found = makes.find((m) => m.name === makeValue);
    if (!found) return;
    fetchGroups(found.id);
  }, [makes, makeValue, fetchGroups]);

  // ── Eager fetch variants when modelValue is pre-populated ─────────────────
  // Ensures "Make / Model / Variant" trigger label renders on mount.
  // Only runs when showVariants=true and groups are already loaded.
  useEffect(() => {
    if (!modelValue || !showVariants || groups.length === 0) return;
    const found = groups.find((g) => g.name === modelValue);
    if (!found) return;
    fetchVariants(found.id);
  }, [groups, modelValue, showVariants, fetchVariants]);

  // ── Click-outside → close panel ───────────────────────────────────────────
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // ── Focus search input whenever panel opens or mode changes ───────────────
  useEffect(() => {
    if (isOpen) {
      // Defer one tick so the input is mounted
      const id = setTimeout(() => searchRef.current?.focus(), 0);
      return () => clearTimeout(id);
    }
  }, [isOpen, mode]);

  // ── Reset highlight when search query or mode changes ─────────────────────
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [search, mode]);

  // ── Scroll highlighted item into view ─────────────────────────────────────
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const el = listRef.current.children[highlightedIndex] as HTMLElement | undefined;
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  // ── Auto-highlight first item after groups load ────────────────────────────
  // Triggered when fetchGroups() resolves (cache hit or network).
  // Only fires when awaitingGroupsRef is true (i.e. we just selected a make).
  useEffect(() => {
    if (
      isOpen &&
      mode === 'group' &&
      groups.length > 0 &&
      awaitingGroupsRef.current
    ) {
      awaitingGroupsRef.current = false;
      setHighlightedIndex(0);
    }
  }, [groups, mode, isOpen]);

  // ── Auto-highlight first item after variants load ──────────────────────────
  // Triggered when fetchVariants() resolves (cache hit or network).
  // Only fires when awaitingVariantsRef is true (i.e. we just selected a group).
  useEffect(() => {
    if (
      isOpen &&
      mode === 'variant' &&
      variants.length > 0 &&
      awaitingVariantsRef.current
    ) {
      awaitingVariantsRef.current = false;
      setHighlightedIndex(0);
    }
  }, [variants, mode, isOpen]);

  // ── Derived: current list + loading flag based on mode ────────────────────
  const currentList: CatalogItem[] =
    mode === 'make' ? makes : mode === 'group' ? groups : variants;

  const isLoading =
    mode === 'make' ? loadingMakes
    : mode === 'group' ? loadingGroups
    : loadingVariants;

  const filteredList = currentList.filter((item) =>
    matchesSearch(item.name, search),
  );

  // ── Trigger display label ──────────────────────────────────────────────────
  const triggerLabel: string = (() => {
    if (!selectedMake) return 'Marka, Model, Varijanta';
    if (multiModel) {
      if (selectedGroups.length === 0) return selectedMake.name;
      return `${selectedMake.name} / ${selectedGroups.map((g) => g.name).join(', ')}`;
    }
    if (!selectedGroup) return selectedMake.name;
    if (!selectedVariant) return `${selectedMake.name} / ${selectedGroup.name}`;
    return `${selectedMake.name} / ${selectedGroup.name} / ${selectedVariant.name}`;
  })();

  const hasSelection = !!selectedMake;

  // ── Panel header text ──────────────────────────────────────────────────────
  const panelTitle: string = (() => {
    switch (mode) {
      case 'make':    return 'Odaberite marku';
      case 'group':   return selectedMake?.name ?? 'Odaberite model';
      case 'variant': return selectedGroup?.name ?? 'Odaberite varijantu';
    }
  })();

  // ── Search placeholder ─────────────────────────────────────────────────────
  const searchPlaceholder: string = (() => {
    switch (mode) {
      case 'make':    return 'Pretraži marku…';
      case 'group':   return 'Pretraži model…';
      case 'variant': return 'Pretraži varijantu…';
    }
  })();

  // ── Open panel ─────────────────────────────────────────────────────────────
  const openPanel = useCallback(() => {
    if (disabled || loadingMakes) return;

    let nextMode: PanelMode = 'make';

    if (selectedMake && !selectedGroup) {
      nextMode = 'group';
      fetchGroups(selectedMake.id);
    } else if (selectedMake && selectedGroup) {
      if (showVariants) {
        nextMode = 'variant';
        fetchVariants(selectedGroup.id);
      } else {
        nextMode = 'group';
        fetchGroups(selectedMake.id);
      }
    }

    setMode(nextMode);
    setSearch('');
    setHighlightedIndex(-1);
    setIsOpen(true);
  }, [
    disabled,
    loadingMakes,
    selectedMake,
    selectedGroup,
    showVariants,
    fetchGroups,
    fetchVariants,
  ]);

  // ── Navigate back one level ────────────────────────────────────────────────
  const goBack = useCallback(() => {
    setSearch('');
    setHighlightedIndex(-1);
    if (mode === 'variant') setMode('group');
    else if (mode === 'group') setMode('make');
  }, [mode]);

  // ── Select make ────────────────────────────────────────────────────────────
  const selectMake = useCallback(
    (make: CatalogItem) => {
      setSelectedMake(make);
      setSelectedGroup(null);
      setSelectedVariant(null);
      setGroups([]);
      setVariants([]);

      onMakeChange(make.name, make.slug, make.id);
      onModelChange('', '', '');
      onModelsChange?.([]);
      onVariantChange?.('', '', '');

      // Keep panel open — advance to group mode immediately
      setIsOpen(true);
      setMode('group');
      setSearch('');
      setHighlightedIndex(-1);
      // Signal that we want to auto-highlight the first group once it loads
      awaitingGroupsRef.current = true;
      fetchGroups(make.id);
    },
    [onMakeChange, onModelChange, onVariantChange, fetchGroups],
  );

  // ── Select group ───────────────────────────────────────────────────────────
  const selectGroup = useCallback(
    (group: CatalogItem) => {
      if (multiModel) {
        const exists = selectedGroups.some((g) => g.id === group.id);
        const next = exists
          ? selectedGroups.filter((g) => g.id !== group.id)
          : [...selectedGroups, group];
        setSelectedGroups(next);
        onModelsChange?.(next.map((g) => ({ name: g.name, slug: g.slug, id: g.id })));
        return;
      }

      setSelectedGroup(group);
      setSelectedVariant(null);
      setVariants([]);

      onModelChange(group.name, group.slug, group.id);
      onVariantChange?.('', '', '');

      if (showVariants) {
        setIsOpen(true);
        setMode('variant');
        setSearch('');
        setHighlightedIndex(-1);
        awaitingVariantsRef.current = true;
        fetchVariants(group.id);
      } else {
        setIsOpen(false);
        setSearch('');
      }
    },
    [multiModel, selectedGroups, onModelsChange, onModelChange, onVariantChange, showVariants, fetchVariants],
  );

  // ── Select variant ─────────────────────────────────────────────────────────
  const selectVariant = useCallback(
    (variant: CatalogItem) => {
      setSelectedVariant(variant);
      onVariantChange?.(variant.name, variant.slug, variant.id);
      setIsOpen(false);
      setSearch('');
    },
    [onVariantChange],
  );

  // ── Dispatch selection for current mode ───────────────────────────────────
  const selectItem = useCallback(
    (item: CatalogItem) => {
      switch (mode) {
        case 'make':    selectMake(item);    break;
        case 'group':   selectGroup(item);   break;
        case 'variant': selectVariant(item); break;
      }
    },
    [mode, selectMake, selectGroup, selectVariant],
  );

  // ── Clear all selections ───────────────────────────────────────────────────
  const clearAll = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedMake(null);
      setSelectedGroup(null);
      setSelectedVariant(null);
      setGroups([]);
      setVariants([]);
      onMakeChange('', '', '');
      onModelChange('', '', '');
      onModelsChange?.([]);
      onVariantChange?.('', '', '');
      setIsOpen(false);
    },
    [onMakeChange, onModelChange, onModelsChange, onVariantChange],
  );

  // ── Keyboard handler on the trigger button ────────────────────────────────
  const handleTriggerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!isOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          openPanel();
        }
        return;
      }
      // When open, ESC and Tab close
      if (e.key === 'Escape') { e.preventDefault(); setIsOpen(false); }
      if (e.key === 'Tab')    { setIsOpen(false); }
    },
    [isOpen, openPanel],
  );

  // ── Keyboard handler on the search input ──────────────────────────────────
  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          break;

        case 'Tab':
          setIsOpen(false);
          break;

        case 'ArrowDown':
          e.preventDefault();
          setHighlightedIndex((i) =>
            Math.min(i + 1, filteredList.length - 1),
          );
          break;

        case 'ArrowUp':
          e.preventDefault();
          setHighlightedIndex((i) => Math.max(i - 1, 0));
          break;

        case 'Enter':
          e.preventDefault();
          if (highlightedIndex >= 0 && filteredList[highlightedIndex]) {
            selectItem(filteredList[highlightedIndex]);
          }
          break;

        case 'Backspace':
          // Navigate back when search is empty
          if (search === '' && mode !== 'make') {
            e.preventDefault();
            goBack();
          }
          break;
      }
    },
    [filteredList, highlightedIndex, search, mode, selectItem, goBack],
  );

  // ── Error display ──────────────────────────────────────────────────────────
  const hasError = !!(makeError || modelError);
  const errorMsg = makeError || modelError;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* ── Optional label ─────────────────────────────────────────────────── */}
      {label && (
        <label
          htmlFor={`${uid}-trigger`}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {/* ── Trigger button ─────────────────────────────────────────────────── */}
      <button
        id={`${uid}-trigger`}
        type="button"
        onClick={openPanel}
        onKeyDown={handleTriggerKeyDown}
        disabled={disabled || loadingMakes}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-describedby={hasError ? `${uid}-error` : undefined}
        className={[
          'w-full px-3 py-2.5 border rounded-lg text-sm bg-white',
          'flex items-center justify-between gap-2 text-left',
          'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
          'disabled:opacity-50 disabled:cursor-not-allowed transition-colors',
          isOpen
            ? 'ring-2 ring-blue-500 border-transparent'
            : hasError
            ? 'border-red-500'
            : 'border-gray-300 hover:border-gray-400',
        ].join(' ')}
      >
        <span
          className={`truncate flex-1 ${
            !hasSelection ? 'text-gray-400' : 'text-gray-900 font-medium'
          }`}
        >
          {loadingMakes ? 'Učitavam…' : triggerLabel}
        </span>

        <span className="flex items-center shrink-0 gap-0.5">
          {hasSelection && (
            <span
              role="button"
              aria-label="Poništi odabir"
              onMouseDown={clearAll}
              className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              <X size={14} />
            </span>
          )}
          <ChevronDown
            size={16}
            className={`text-gray-400 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {/* ── Error message ──────────────────────────────────────────────────── */}
      {hasError && (
        <p id={`${uid}-error`} className="text-red-500 text-sm mt-1">
          {errorMsg}
        </p>
      )}

      {/* ── Dropdown panel ─────────────────────────────────────────────────── */}
      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={`${uid}-trigger`}
          className="absolute top-full left-0 right-0 z-50 mt-1 w-full max-w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
        >
          {/* ── Panel header: title + back button ──────────────────────────── */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-100 bg-gray-50 min-h-[40px]">
            {mode !== 'make' && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus on search
                  goBack();
                }}
                className="p-1 rounded-md hover:bg-gray-200 text-gray-500 hover:text-gray-800 transition-colors shrink-0"
                aria-label="Nazad"
                tabIndex={-1}
              >
                <ChevronLeft size={16} />
              </button>
            )}
            <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide truncate">
              {panelTitle}
            </span>
          </div>

          {/* ── Search input ────────────────────────────────────────────────── */}
          <div className="px-3 py-2 border-b border-gray-100">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg
                  focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                  placeholder-gray-400"
              />
            </div>
          </div>

          {/* ── Option list ─────────────────────────────────────────────────── */}
          <ul
            ref={listRef}
            className="max-h-64 overflow-y-auto py-1"
          >
            {isLoading ? (
              <li className="px-4 py-3 text-sm text-gray-400 text-center select-none">
                Učitavam…
              </li>
            ) : filteredList.length === 0 ? (
              <li className="px-4 py-3 text-sm text-gray-400 text-center select-none">
                {search.trim() ? 'Nema rezultata' : 'Nema dostupnih'}
              </li>
            ) : (
              filteredList.map((item, idx) => {
                const isHighlighted = idx === highlightedIndex;
                const isSelected =
                  mode === 'make'
                    ? item.id === selectedMake?.id
                    : mode === 'group'
                    ? (multiModel ? selectedGroups.some((g) => g.id === item.id) : item.id === selectedGroup?.id)
                    : item.id === selectedVariant?.id;

                return (
                  <li
                    key={item.id}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      e.preventDefault(); // prevent blur before selection fires
                      selectItem(item);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={[
                      'px-4 py-2 text-sm cursor-pointer flex items-center justify-between select-none',
                      isHighlighted && !isSelected ? 'bg-blue-50' : '',
                      isSelected
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-gray-800',
                      !isHighlighted && !isSelected ? 'hover:bg-gray-50' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="truncate">{item.name}</span>
                    {isSelected && (
                      <Check
                        size={14}
                        className="ml-2 text-blue-500 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })
            )}
          </ul>

          {/* ── Footer hint (keyboard shortcuts) ────────────────────────────── */}
          <div className="px-3 py-1.5 border-t border-gray-100 bg-gray-50 flex items-center gap-3 text-[10px] text-gray-400">
            <span>↑↓ navigacija</span>
            <span>↵ odaberi</span>
            <span>⌫ nazad</span>
            <span>Esc zatvori</span>
          </div>
        </div>
      )}
    </div>
  );
}
