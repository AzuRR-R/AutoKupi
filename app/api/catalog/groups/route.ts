/**
 * GET /api/catalog/groups
 *
 * Backward-compatibility alias for /api/catalog/models.
 * Returns model lines (car_model_groups) for a make.
 *
 * Params:
 *   ?make_id=<uuid>   — UUID of car_makes row (preferred)
 *   ?makeSlug=bmw     — make slug (legacy)
 *   &q=               — optional search filter
 *
 * Returns: { groups: [{id, name, slug, make_id}] }
 *
 * New code should use /api/catalog/models instead.
 * This endpoint is kept for backward compat with existing UI components.
 *
 * Public, read-only. Filtered by is_active=true via RLS.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getModels } from '@/lib/db/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const makeId   = req.nextUrl.searchParams.get('make_id')  ?? '';
  const makeSlug = req.nextUrl.searchParams.get('makeSlug') ?? '';
  const q        = req.nextUrl.searchParams.get('q')        ?? undefined;

  if (!makeId.trim() && !makeSlug.trim()) {
    return NextResponse.json({ groups: [] }, { status: 200 });
  }

  let groups;
  if (makeId.trim()) {
    groups = await getModels(makeId.trim(), q, true);
  } else {
    groups = await getModels(makeSlug.trim(), q, false);
  }

  // Return as "groups" key for backward compat
  return NextResponse.json({ groups }, { status: 200 });
}
