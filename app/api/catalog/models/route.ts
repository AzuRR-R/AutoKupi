/**
 * GET /api/catalog/models
 *
 * Returns model lines (car_model_groups — the "Series/Line" layer) for a make.
 * This is the PRIMARY endpoint for the Model/Serija dropdown (mobile.de style).
 *
 * Params (at least one required):
 *   ?make_id=<uuid>     — UUID of car_makes row (preferred)
 *   ?makeSlug=bmw       — make slug (legacy / backward compat)
 *   &q=                 — optional search filter
 *
 * Returns: { models: [{id, name, slug, make_id}] }
 *
 * NOTE: This endpoint previously returned car_models (NHTSA data) — that was
 * incorrect. It now returns car_model_groups which is the actual "Model" layer
 * used throughout the UI. /api/catalog/groups is kept as a backward-compat alias.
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

  // Prefer make_id (UUID), fall back to makeSlug
  if (!makeId.trim() && !makeSlug.trim()) {
    return NextResponse.json({ models: [] }, { status: 200 });
  }

  let models;
  if (makeId.trim()) {
    models = await getModels(makeId.trim(), q, true);
  } else {
    models = await getModels(makeSlug.trim(), q, false);
  }

  return NextResponse.json({ models }, { status: 200 });
}
