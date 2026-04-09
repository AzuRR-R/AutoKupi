import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';

/**
 * GET /api/meta/instagram/connect
 * Redirects the admin to the Facebook OAuth dialog.
 * Stores a CSRF state token in an HttpOnly cookie.
 */
export async function GET(): Promise<NextResponse> {
  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_REDIRECT_URI;

  if (!appId || !redirectUri) {
    return NextResponse.json(
      { error: 'META_APP_ID ili META_REDIRECT_URI nisu konfigurisani' },
      { status: 500 }
    );
  }

  // Generate CSRF state token
  const state = randomUUID();

  // Store state in HttpOnly cookie (15-minute TTL)
  const cookieStore = await cookies();
  cookieStore.set('ig_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 15, // 15 minutes
    path: '/',
  });

  const scope = [
    'pages_show_list',
    'pages_read_engagement',
    'instagram_basic',
    'instagram_content_publish',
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
