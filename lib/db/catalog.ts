/**
 * lib/db/catalog.ts
 *
 * Server-side DB helpers for the car catalog (makes, models/groups, variants).
 *
 * Hierarchy: car_makes → car_model_groups (= "Model/Series") → car_model_variants (= "Variant")
 *
 * All reads use the server client (public RLS policies allow SELECT for active rows).
 * Writes (suggestions) are disabled — catalog is locked/read-only.
 *
 * API naming convention (mobile.de style):
 *   getMakes()   → car_makes (filtered by is_active=true via RLS)
 *   getModels()  → car_model_groups (the "Model/Series" layer, e.g. "3 Series")
 *   getVariants()→ car_model_variants (e.g. "320d")
 *
 * getGroups() is kept as an alias for getModels() for backward compatibility.
 */
import { createClient } from '@/lib/supabase/server';
import type {
  CarMake,
  CarModel,
  CarModelGroup,
  CarModelVariant,
} from '@/types/database';

// ── Slug normalisation ────────────────────────────────────────────────────────

export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ── Makes ────────────────────────────────────────────────────────────────────

export interface MakeRow {
  id: string;
  name: string;
  slug: string;
}

/**
 * Returns all active makes, optionally filtered by search query.
 * Ordered alphabetically. RLS enforces is_active=true.
 */
export async function getMakes(q?: string): Promise<MakeRow[]> {
  const supabase = await createClient();

  let query = supabase
    .from('car_makes')
    .select('id, name, slug')
    .eq('is_visible', true)
    .order('name', { ascending: true })
    .limit(500);

  if (q && q.trim().length > 0) {
    query = query.ilike('name', `%${q.trim()}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[catalog] getMakes error:', error.message);
    return [];
  }

  return (data ?? []) as MakeRow[];
}

// ── Models (= car_model_groups, the "Series/Line" layer) ─────────────────────

export interface ModelRow {
  id: string;
  name: string;
  slug: string;
  make_id: string;
}

/**
 * Returns model lines (car_model_groups) for a given make.
 * Accepts either makeSlug (string) or makeId (UUID) — at least one required.
 * Ordered by sort_order then name. RLS enforces is_active=true.
 */
export async function getModels(
  makeSlugOrId: string,
  q?: string,
  byId = false,
): Promise<ModelRow[]> {
  const supabase = await createClient();

  // Resolve make row
  let makeId: string | null = null;

  if (byId) {
    // Caller passed a UUID directly
    makeId = makeSlugOrId;
  } else {
    // Caller passed a slug — resolve to id
    const { data: make, error: makeError } = await supabase
      .from('car_makes')
      .select('id')
      .eq('slug', makeSlugOrId)
      .single();

    if (makeError || !make) return [];
    makeId = make.id as string;
  }

  if (!makeId) return [];

  let query = supabase
    .from('car_model_groups')
    .select('id, name, slug, make_id')
    .eq('make_id', makeId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
    .limit(300);

  if (q && q.trim().length > 0) {
    query = query.ilike('name', `%${q.trim()}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[catalog] getModels error:', error.message);
    return [];
  }

  return (data ?? []) as ModelRow[];
}

/**
 * Alias for getModels() — kept for backward compatibility with existing callers
 * that use the "groups" terminology.
 */
export async function getGroups(makeSlug: string, q?: string): Promise<ModelRow[]> {
  return getModels(makeSlug, q, false);
}

// ── Variants (= car_model_variants) ──────────────────────────────────────────

export interface VariantRow {
  id: string;
  name: string;
  slug: string;
  make_id: string;
  group_id: string | null;
  model_id: string | null;
}

/**
 * Returns active variants for a model group.
 *
 * Preferred call: getVariants({ groupId: '<uuid>' })
 * Legacy call:    getVariants({ modelId: '<uuid>' })   ← alias for groupId
 * Slug call:      getVariants({ makeSlug: 'bmw', groupSlug: '3-series' })
 *
 * groupId / modelId refer to a car_model_groups.id (NOT car_models.id).
 * When either ID is provided, makeSlug/groupSlug are ignored.
 * RLS enforces is_active=true.
 */
export async function getVariants(
  options: {
    groupId?: string;       // UUID of car_model_groups row (preferred name)
    modelId?: string;       // legacy alias for groupId — same semantics
    makeSlug?: string;      // legacy: make slug
    groupSlug?: string;     // legacy: group slug within make
    q?: string;
  },
): Promise<VariantRow[]> {
  const supabase = await createClient();

  // Normalize: groupId is the preferred name; modelId is a backward-compat alias
  let groupId: string | null = null;

  const resolvedGroupId = options.groupId ?? options.modelId;

  if (resolvedGroupId) {
    // Direct group_id lookup — no extra query needed
    groupId = resolvedGroupId;
  } else if (options.makeSlug) {
    // Legacy path: resolve make → group
    const { data: make, error: makeError } = await supabase
      .from('car_makes')
      .select('id')
      .eq('slug', options.makeSlug)
      .single();

    if (makeError || !make) return [];

    if (options.groupSlug) {
      const { data: group } = await supabase
        .from('car_model_groups')
        .select('id')
        .eq('slug', options.groupSlug)
        .eq('make_id', make.id)
        .single();

      if (group) groupId = group.id as string;
    }

    // If no groupSlug, return all variants for the make (no group filter)
    let query = supabase
      .from('car_model_variants')
      .select('id, name, slug, make_id, group_id, model_id')
      .eq('make_id', make.id)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
      .limit(300);

    if (groupId) {
      query = query.eq('group_id', groupId);
    }

    if (options.q && options.q.trim().length > 0) {
      query = query.ilike('name', `%${options.q.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[catalog] getVariants (legacy) error:', error.message);
      return [];
    }
    return (data ?? []) as VariantRow[];
  } else {
    return [];
  }

  // groupId / modelId path: query by group_id directly
  let query = supabase
    .from('car_model_variants')
    .select('id, name, slug, make_id, group_id, model_id')
    .eq('group_id', groupId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
    .limit(300);

  if (options.q && options.q.trim().length > 0) {
    query = query.ilike('name', `%${options.q.trim()}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[catalog] getVariants error:', error.message);
    return [];
  }

  return (data ?? []) as VariantRow[];
}

// ── Re-export types for convenience ──────────────────────────────────────────
export type { CarMake, CarModel, CarModelGroup, CarModelVariant };
