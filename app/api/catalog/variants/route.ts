/**
 * GET /api/catalog/variants
 *
 * Returns active variants (car_model_variants) for a model group.
 *
 * Preferred param:
 *   ?group_id=<uuid>          — UUID of car_model_groups row (preferred)
 *
 * Legacy params (backward compat — all still accepted):
 *   ?model_id=<uuid>          — alias for group_id (old name, still works)
 *   ?makeSlug=bmw&groupSlug=3-series
 *
 * group_id takes priority over model_id when both are present.
 * When either ID param is present, makeSlug/groupSlug are ignored.
 * Optional: &q= for client-side search pre-filter.
 *
 * Public, read-only. Returns empty array if no variants exist.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getVariants } from '@/lib/db/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  // group_id is the preferred param name (clear semantics).
  // model_id is the legacy alias — accepted for backward compat.
  const groupId  = req.nextUrl.searchParams.get('group_id')  ?? undefined;
  const modelId  = req.nextUrl.searchParams.get('model_id')  ?? undefined;
  const makeSlug = req.nextUrl.searchParams.get('makeSlug')  ?? undefined;
  const groupSlug = req.nextUrl.searchParams.get('groupSlug') ?? undefined;
  const q        = req.nextUrl.searchParams.get('q')         ?? undefined;

  // Resolve: group_id wins over model_id (same semantics, different name)
  const resolvedGroupId = groupId ?? modelId;

  // Require at least resolvedGroupId or makeSlug
  if (!resolvedGroupId && !makeSlug) {
    return NextResponse.json({ variants: [] }, { status: 200 });
  }

  const variants = await getVariants({ groupId: resolvedGroupId, makeSlug, groupSlug, q });

  return NextResponse.json({ variants }, { status: 200 });
}
