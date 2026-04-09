/**
 * GET /api/models?make_id=<uuid>
 *
 * Returns all models for a given make (must be is_visible=true), sorted by name ASC.
 * Cached per make_id for 1 hour via Next.js unstable_cache.
 *
 * Response: { models: Array<{ id: string; name: string; slug: string; make_id: string }> }
 *
 * Error cases:
 *  - Missing make_id          → { models: [] }
 *  - Make not found           → { models: [] }
 *  - Make is not visible      → { models: [] }
 *
 * Populated by: scripts/nhtsa-full-import.ts
 */
import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

// ── Cached DB fetch ───────────────────────────────────────────────────────────

/**
 * Fetches models for a make_id, with 1-hour cache per make_id.
 * Returns null if the make doesn't exist or is not visible.
 */
const fetchModels = unstable_cache(
  async (makeId: string) => {
    const supabase = await createClient();

    // Validate make exists and is visible
    const { data: make, error: makeErr } = await supabase
      .from('car_makes')
      .select('id, is_visible, source')
      .eq('id', makeId)
      .single();

    if (makeErr || !make) return null;
    if (!make.is_visible) return null;

    // Manual makes have no NHTSA models — return empty immediately
    if ((make.source as string) === 'manual') return [];

    // Fetch models
    const { data: models, error: modelsErr } = await supabase
      .from('car_models')
      .select('id, name, slug, make_id')
      .eq('make_id', makeId)
      .order('name', { ascending: true })
      .limit(1000);

    if (modelsErr) {
      console.error('[/api/models] DB error:', modelsErr.message);
      return [];
    }

    return models ?? [];
  },
  ['api-models'],
  { revalidate: 3600 },
);

// ── Route handler ─────────────────────────────────────────────────────────────

export const dynamic = 'force-dynamic'; // allow query params; caching is done via unstable_cache

export async function GET(req: NextRequest): Promise<NextResponse> {
  const makeId = req.nextUrl.searchParams.get('make_id') ?? '';

  if (!makeId.trim()) {
    return NextResponse.json({ models: [] }, { status: 200 });
  }

  // Basic UUID format check to avoid DB errors on garbage input
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID_RE.test(makeId)) {
    return NextResponse.json({ models: [] }, { status: 200 });
  }

  try {
    const models = await fetchModels(makeId);

    if (models === null) {
      // Make not found or not visible
      return NextResponse.json({ models: [] }, { status: 200 });
    }

    return NextResponse.json(
      { models },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      },
    );
  } catch (err) {
    console.error('[/api/models] Unexpected error:', err);
    return NextResponse.json({ models: [] }, { status: 200 });
  }
}
