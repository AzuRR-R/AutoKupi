/**
 * GET /api/makes
 *
 * Returns all car makes where is_visible=true, sorted by name ASC.
 * Cached for 1 hour (Next.js ISR revalidation).
 *
 * Response: { makes: Array<{ id: string; name: string; slug: string }> }
 *
 * Populated by: scripts/nhtsa-full-import.ts
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Cache this route for 1 hour
export const revalidate = 3600;

export async function GET(): Promise<NextResponse> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('car_makes')
      .select('id, name, slug')
      .eq('is_visible', true)
      .order('name', { ascending: true })
      .limit(500);

    if (error) {
      console.error('[/api/makes] DB error:', error.message);
      return NextResponse.json({ makes: [] }, { status: 200 });
    }

    return NextResponse.json(
      { makes: data ?? [] },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      },
    );
  } catch (err) {
    console.error('[/api/makes] Unexpected error:', err);
    return NextResponse.json({ makes: [] }, { status: 200 });
  }
}
