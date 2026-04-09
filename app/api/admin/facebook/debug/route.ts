/**
 * Admin-only Facebook token diagnostics endpoint.
 *
 * GET /api/admin/facebook/debug
 *
 * Returns token validity, granted scopes, expiry, and any missing required
 * scopes — without ever exposing the raw token value.
 *
 * Protected: requires an authenticated Supabase session.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { debugFacebookToken, REQUIRED_FB_SCOPES } from '@/lib/social/facebook-debug';

export async function GET(): Promise<NextResponse> {
  // ── Auth guard ──────────────────────────────────────────────────────────────
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // ── Token presence check ────────────────────────────────────────────────────
  const accessTokenRaw = process.env.FACEBOOK_PAGE_ACCESS_TOKEN ?? '';
  const accessToken = accessTokenRaw.trim();

  if (!accessToken) {
    return NextResponse.json(
      { error: 'FACEBOOK_PAGE_ACCESS_TOKEN is not configured' },
      { status: 500 },
    );
  }

  // ── Inspect token via Graph API ─────────────────────────────────────────────
  const result = await debugFacebookToken(accessToken);

  // ── Build safe response (no raw token) ─────────────────────────────────────
  const tokenPreview =
    accessToken.length > 10
      ? `${accessToken.slice(0, 6)}...${accessToken.slice(-4)}`
      : '(too short to mask)';

  return NextResponse.json({
    token_preview: tokenPreview,
    token_length: accessToken.length,
    required_scopes: REQUIRED_FB_SCOPES,
    ...result,
  });
}
