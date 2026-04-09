import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServiceClient } from '@/lib/supabase/server';

const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

interface TokenResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  error?: { message: string; type: string; code: number; fbtrace_id?: string };
}

interface PageAccount {
  id: string;
  name: string;
  access_token: string;
}

interface MeAccountsResponse {
  data?: PageAccount[];
  error?: { message: string; code?: number };
}

/** Safe token preview for logging — never logs the full token value. */
function tokenPreview(token: string): string {
  return `${token.slice(0, 6)}... (len=${token.length})`;
}

/**
 * GET /api/meta/facebook/callback
 *
 * Handles the Facebook OAuth callback for Facebook Page autopost.
 *
 * Flow:
 *   1. Validate CSRF state (fb_oauth_state cookie)
 *   2. Exchange `code` → short-lived user token
 *   3. Exchange short-lived → long-lived user token (60 days) via fb_exchange_token
 *      ↳ This is the critical step that prevents OAuthException 190/463 (token expiry).
 *        Short-lived tokens expire in ~1 hour; long-lived tokens last ~60 days.
 *   4. Fetch Page access token from /me/accounts using the long-lived user token
 *      ↳ Page tokens derived from a long-lived user token are also long-lived (never expire
 *        as long as the user has not revoked access).
 *   5. Upsert platform_integrations row (provider='facebook') with the Page token
 *   6. Redirect to admin page with ?connected=1
 *
 * Required env vars:
 *   META_APP_ID          — Facebook App ID
 *   META_APP_SECRET      — Facebook App Secret (server-side only, never logged)
 *   META_FB_REDIRECT_URI — Must match the URI registered in the Facebook App dashboard
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const adminUrl = '/admin/integrations/facebook';

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const stateParam = searchParams.get('state');
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    // User denied access
    if (errorParam) {
      console.warn('[FB OAuth] User denied access:', errorParam, errorDescription);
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
    const storedState = cookieStore.get('fb_oauth_state')?.value;

    if (!storedState || storedState !== stateParam) {
      console.error('[FB OAuth] CSRF state mismatch');
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=csrf_mismatch`, request.url)
      );
    }

    // Clear state cookie
    cookieStore.delete('fb_oauth_state');

    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_FB_REDIRECT_URI;

    if (!appId || !appSecret || !redirectUri) {
      console.error('[FB OAuth] Missing META_APP_ID, META_APP_SECRET, or META_FB_REDIRECT_URI');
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
      console.error(
        '[FB OAuth] Short-lived token exchange failed:',
        JSON.stringify({ error: shortTokenData.error, status: shortTokenRes.status })
      );
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=token_exchange_failed`, request.url)
      );
    }

    const shortLivedToken = shortTokenData.access_token;
    console.log('[FB OAuth] Short-lived token obtained:', tokenPreview(shortLivedToken));

    // ── Step 2: Exchange short-lived → long-lived user token (60 days) ────────
    //
    // WHY: Short-lived user tokens expire in ~1 hour, causing OAuthException 190/463.
    // A long-lived user token lasts ~60 days. Page tokens derived from a long-lived
    // user token are effectively permanent (non-expiring) as long as access is not revoked.
    //
    // API: GET /oauth/access_token
    //        ?grant_type=fb_exchange_token
    //        &client_id=APP_ID
    //        &client_secret=APP_SECRET
    //        &fb_exchange_token=SHORT_LIVED_USER_TOKEN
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
      console.error(
        '[FB OAuth] Long-lived token exchange failed:',
        JSON.stringify({ error: longTokenData.error, status: longTokenRes.status })
      );
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=long_token_failed`, request.url)
      );
    }

    const longLivedUserToken = longTokenData.access_token;
    const expiresIn = longTokenData.expires_in ?? null; // seconds (~5183944 ≈ 60 days)
    console.log(
      '[FB OAuth] Long-lived user token obtained:',
      tokenPreview(longLivedUserToken),
      expiresIn ? `expires_in=${expiresIn}s` : 'no expiry'
    );

    // ── Step 3: Fetch Page access token from /me/accounts ─────────────────────
    //
    // Using the long-lived user token here ensures the resulting Page token
    // is also long-lived (non-expiring for Page tokens derived from LL user tokens).
    const accountsRes = await fetch(
      `${GRAPH_BASE}/me/accounts?fields=id,name,access_token&access_token=${encodeURIComponent(longLivedUserToken)}`
    );
    const accountsData = (await accountsRes.json()) as MeAccountsResponse;

    if (!accountsRes.ok || !accountsData.data) {
      console.error(
        '[FB OAuth] Failed to fetch pages:',
        JSON.stringify({ error: accountsData.error, status: accountsRes.status })
      );
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=pages_fetch_failed`, request.url)
      );
    }

    if (accountsData.data.length === 0) {
      console.error('[FB OAuth] No Facebook Pages found for this user');
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=no_pages_found`, request.url)
      );
    }

    // Use the first page (admins typically manage one page)
    const page = accountsData.data[0];
    const pageId = page.id;
    const pageToken = page.access_token;
    const pageName = page.name;

    console.log(
      `[FB OAuth] Page token obtained for page "${pageName}" (id=${pageId}):`,
      tokenPreview(pageToken)
    );

    // ── Step 4: Upsert platform_integrations (provider='facebook') ────────────
    //
    // Stores the Page access token (not the user token) — this is what the
    // Graph API requires for posting to a Page.
    // ig_user_id is NULL for Facebook integrations (migration 007 makes it nullable).
    const tokenExpiresAt = expiresIn
      ? new Date(Date.now() + expiresIn * 1000).toISOString()
      : null;

    const db = createServiceClient();
    const { error: upsertError } = await db
      .from('platform_integrations')
      .upsert(
        {
          provider: 'facebook',
          page_id: pageId,
          ig_user_id: null,          // not applicable for Facebook
          access_token: pageToken,   // long-lived Page token
          token_expires_at: tokenExpiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'provider' }
      );

    if (upsertError) {
      console.error('[FB OAuth] DB upsert failed:', upsertError.message);
      return NextResponse.redirect(
        new URL(`${adminUrl}?error=db_error`, request.url)
      );
    }

    console.log(
      `[FB OAuth] Connected: page_id=${pageId} page_name="${pageName}" token_expires_at=${tokenExpiresAt ?? 'never'}`
    );

    return NextResponse.redirect(
      new URL(`${adminUrl}?connected=1`, request.url)
    );
  } catch (err) {
    console.error(
      '[FB OAuth] Unexpected error:',
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.redirect(
      new URL(`${adminUrl}?error=unexpected`, request.url)
    );
  }
}
