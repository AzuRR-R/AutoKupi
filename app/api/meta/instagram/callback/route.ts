import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServiceClient } from '@/lib/supabase/server';

const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

interface TokenResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  error?: { message: string; type: string; code: number };
}

interface PageAccount {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: { id: string };
}

interface MeAccountsResponse {
  data?: PageAccount[];
  error?: { message: string };
}

/**
 * GET /api/meta/instagram/callback
 * Handles the Facebook OAuth callback:
 * 1. Validates CSRF state
 * 2. Exchanges code → short-lived token
 * 3. Exchanges → long-lived token
 * 4. Finds FB Page with instagram_business_account
 * 5. Upserts platform_integrations row
 * 6. Redirects to admin page with ?connected=1
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const adminUrl = '/admin/integrations/instagram';

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const stateParam = searchParams.get('state');
    const errorParam = searchParams.get('error');

    // User denied access
    if (errorParam) {
      console.warn('[IG OAuth] User denied access:', errorParam);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=access_denied`, request.url)
      );
    }

    if (!code || !stateParam) {
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=missing_params`, request.url)
      );
    }

    // ── CSRF validation ───────────────────────────────────────────────────────
    const cookieStore = await cookies();
    const storedState = cookieStore.get('ig_oauth_state')?.value;

    if (!storedState || storedState !== stateParam) {
      console.error('[IG OAuth] CSRF state mismatch');
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=csrf_mismatch`, request.url)
      );
    }

    // Clear state cookie
    cookieStore.delete('ig_oauth_state');

    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI;

    if (!appId || !appSecret || !redirectUri) {
      console.error('[IG OAuth] Missing META env vars');
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=config_missing`, request.url)
      );
    }

    // ── Step 1: Exchange code → short-lived user token ────────────────────────
    const shortTokenRes = await fetch(
      `${GRAPH_BASE}/oauth/access_token?` +
        new URLSearchParams({
          client_id: appId,
          client_secret: appSecret,
          redirect_uri: redirectUri,
          code,
        }).toString()
    );
    const shortTokenData = (await shortTokenRes.json()) as TokenResponse;

    if (!shortTokenRes.ok || !shortTokenData.access_token) {
      console.error('[IG OAuth] Short-lived token exchange failed:', shortTokenData.error?.message);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=token_exchange_failed`, request.url)
      );
    }

    const shortLivedToken = shortTokenData.access_token;

    // ── Step 2: Exchange → long-lived token (60-day) ──────────────────────────
    const longTokenRes = await fetch(
      `${GRAPH_BASE}/oauth/access_token?` +
        new URLSearchParams({
          grant_type: 'fb_exchange_token',
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: shortLivedToken,
        }).toString()
    );
    const longTokenData = (await longTokenRes.json()) as TokenResponse;

    if (!longTokenRes.ok || !longTokenData.access_token) {
      console.error('[IG OAuth] Long-lived token exchange failed:', longTokenData.error?.message);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=long_token_failed`, request.url)
      );
    }

    const longLivedToken = longTokenData.access_token;
    const expiresIn = longTokenData.expires_in ?? null; // seconds

    // ── Step 3: Find FB Page with instagram_business_account ─────────────────
    const accountsRes = await fetch(
      `${GRAPH_BASE}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${encodeURIComponent(longLivedToken)}`
    );
    const accountsData = (await accountsRes.json()) as MeAccountsResponse;

    if (!accountsRes.ok || !accountsData.data) {
      console.error('[IG OAuth] Failed to fetch pages:', accountsData.error?.message);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=pages_fetch_failed`, request.url)
      );
    }

    // Find the first page that has an instagram_business_account
    const page = accountsData.data.find(
      (p) => p.instagram_business_account?.id
    );

    if (!page || !page.instagram_business_account?.id) {
      console.error('[IG OAuth] No page with instagram_business_account found');
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=no_ig_account`, request.url)
      );
    }

    const pageId = page.id;
    const igUserId = page.instagram_business_account.id;

    // ── Step 4: Upsert platform_integrations ──────────────────────────────────
    const tokenExpiresAt = expiresIn
      ? new Date(Date.now() + expiresIn * 1000).toISOString()
      : null;

    const db = createServiceClient();
    const { error: upsertError } = await db
      .from('platform_integrations')
      .upsert(
        {
          provider: 'instagram',
          page_id: pageId,
          ig_user_id: igUserId,
          access_token: longLivedToken,
          token_expires_at: tokenExpiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'provider' }
      );

    if (upsertError) {
      console.error('[IG OAuth] DB upsert failed:', upsertError.message);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=db_error`, request.url)
      );
    }

    console.log(`[IG OAuth] Connected: page_id=${pageId} ig_user_id=${igUserId}`);

    return NextResponse.redirect(
      new URL(`${adminUrl}?connected=1`, request.url)
    );
  } catch (err) {
    console.error('[IG OAuth] Unexpected error:', err instanceof Error ? err.message : String(err));
    return NextResponse.redirect(
      new URL(`${adminUrl}?error=unexpected`, request.url)
    );
  }
}
