/**
 * GET /api/catalog/makes?q=
 *
 * Returns car makes from DB. Public, read-only.
 * Fast: indexed query on car_makes.name.
 * Falls back to empty array if catalog not yet synced.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getMakes } from '@/lib/db/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const q = req.nextUrl.searchParams.get('q') ?? undefined;

  const makes = await getMakes(q);

  return NextResponse.json({ makes }, { status: 200 });
}
