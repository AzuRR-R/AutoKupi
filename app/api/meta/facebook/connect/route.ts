import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';

/**
 * GET /api/meta/facebook/connect
 *
 * Initiates the Facebook OAuth flow for Facebook Page autopost.
 * Redirects the admin to the Facebook OAuth dialog.
 * Stores a CSRF state token in an HttpOnly cookie.
 *
 * Required env vars:
 *   META_APP_ID          — Facebook App ID
 *   META_FB_REDIRECT_URI — Must be registered in the Facebook App dashboard,
 *                          e.g. https://yourdomain.com/api/meta/facebook/callback
 *
 * Scopes requested:
 *   pages_show_list        — list pages the user manages
 *   pages_read_engagement  — read page engagement data
 *   pages_manage_posts     — create posts on the page (required for autopost)
 */
export async function GET(): Promise<NextResponse> {
  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_FB_REDIRECT_URI;

  if (!appId || !redirectUri) {
    return NextResponse.json(
      { error: 'META_APP_ID or META_FB_REDIRECT_URI not configured' },
      { status: 500 }
    );
  }

  // Generate CSRF state token
  const state = randomUUID();

  // Store state in HttpOnly cookie (15-minute TTL)
  const cookieStore = await cookies();
  cookieStore.set('fb_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 15, // 15 minutes
    path: '/',
  });

  const scope = [
    'pages_show_list',
    'pages_read_engagement',
    'pages_manage_posts',
  ].join(',');

  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope,
    response_type: 'code',
    state,
  });

  const oauthUrl = `https://www.facebook.com/dialog/oauth?${params.toString()}`;

  return NextResponse.redirect(oauthUrl);
}
