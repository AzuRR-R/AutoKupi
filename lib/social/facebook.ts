/**
 * Facebook Page autopost helper
 * Posts car listings to Facebook Page using Graph API.
 *
 * Token resolution order (prevents OAuthException 190/463 — expired token):
 *   1. DB: platform_integrations WHERE provider='facebook' (long-lived Page token via OAuth)
 *   2. ENV fallback: FACEBOOK_PAGE_ID + FACEBOOK_PAGE_ACCESS_TOKEN (legacy, may expire)
 *
 * To obtain a non-expiring token, run the Facebook OAuth flow:
 *   GET /api/meta/facebook/connect  →  /api/meta/facebook/callback
 * This exchanges the short-lived user token for a long-lived one, then derives
 * a long-lived Page token that does not expire as long as access is not revoked.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';

// ── Integration loader ────────────────────────────────────────────────────────

interface FacebookIntegration {
  pageId: string;
  accessToken: string;
  tokenExpiresAt: string | null;
}

/**
 * Load the stored Facebook Page integration from DB (service-role only).
 * Returns null if not yet connected via OAuth.
 */
async function getFacebookIntegration(): Promise<FacebookIntegration | null> {
  try {
    const db = createServiceClient();
    const { data, error } = await db
      .from('platform_integrations')
      .select('page_id, access_token, token_expires_at')
      .eq('provider', 'facebook')
      .maybeSingle();

    if (error) {
      console.error('[Facebook] Failed to load DB integration:', error.message);
      return null;
    }
    if (!data) return null;

    return {
      pageId: data.page_id as string,
      accessToken: data.access_token as string,
      tokenExpiresAt: (data.token_expires_at as string | null) ?? null,
    };
  } catch {
    return null;
  }
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface CarData {
  make: string;
  model: string;
  year: number;
  price: number;
  currency?: string;
  city: string;
  slug: string;
  mileage?: number | null;
  coverImageUrl?: string | null;
}

interface FacebookPostResult {
  success: boolean;
  postId?: string;
  error?: string;
  mode?: 'photo' | 'feed';
}

/**
 * Post a car listing to Facebook Page
 * Uses Facebook Graph API with Page access token
 * Tries photo post first if imageUrl provided, falls back to text post
 */
export async function postCarToFacebookPage(
  car: CarData,
  imageUrl?: string
): Promise<FacebookPostResult> {
  try {
    // Check if autopost is enabled
    const enabled = process.env.FACEBOOK_AUTOPOST_ENABLED === 'true';
    if (!enabled) {
      console.log('[Facebook] Autopost disabled, skipping');
      return { success: true, postId: 'disabled' };
    }

    // ── Token resolution: DB first, env fallback ──────────────────────────────
    // Prefer the DB integration (long-lived Page token obtained via OAuth flow).
    // Fall back to env vars for backward compatibility with existing deployments.
    let pageId: string;
    let accessToken: string;

    const dbIntegration = await getFacebookIntegration();

    if (dbIntegration) {
      pageId = dbIntegration.pageId;
      accessToken = dbIntegration.accessToken;
      console.log(
        `[Facebook] Using DB token (page_id=${pageId}) preview=${accessToken.slice(0, 6)}... len=${accessToken.length}`
      );
    } else {
      // Legacy env-var path — token may expire (OAuthException 190/463).
      // Run /api/meta/facebook/connect to obtain a long-lived token via OAuth.
      const envPageId = process.env.FACEBOOK_PAGE_ID?.trim();
      const envTokenRaw = process.env.FACEBOOK_PAGE_ACCESS_TOKEN ?? '';
      const envToken = envTokenRaw.trim();

      if (!envPageId || !envToken) {
        console.error('[Facebook] No DB integration and missing FACEBOOK_PAGE_ID / FACEBOOK_PAGE_ACCESS_TOKEN env vars');
        return { success: false, error: 'Missing Facebook credentials' };
      }

      // Detect env concatenation: token must not contain whitespace, 'TWILIO_', or '='
      // These are symptoms of a missing newline in .env.local
      const tokenHasWhitespace = /\s/.test(envToken);
      const tokenHasEnvKey =
        envToken.includes('TWILIO_') ||
        envToken.includes('SUPABASE_') ||
        envToken.includes('NEXT_PUBLIC_');
      const tokenHasEquals = envToken.includes('=');

      if (process.env.NODE_ENV !== 'production') {
        console.log(
          `[Facebook] Using ENV token (legacy) preview=${envToken.slice(0, 6)}... len=${envToken.length}` +
          ` has_ws=${tokenHasWhitespace} has_env_key=${tokenHasEnvKey} has_equals=${tokenHasEquals}`
        );
      }

      if (tokenHasWhitespace || tokenHasEnvKey || tokenHasEquals) {
        console.error(
          '[Facebook] FACEBOOK_PAGE_ACCESS_TOKEN is malformed (env formatting). Fix .env.local newlines.'
        );
        return {
          success: false,
          error: 'FACEBOOK_PAGE_ACCESS_TOKEN is malformed (env formatting). Fix .env.local newlines.',
        };
      }

      pageId = envPageId;
      accessToken = envToken;
    }

    // Build absolute URL safely
    let baseUrl = process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    
    // Ensure base starts with http:// or https://
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }
    
    // Remove trailing slashes
    baseUrl = baseUrl.replace(/\/+$/, '');
    
    // Build path (must start with /)
    const path = `/cars/${car.slug}`;
    
    // Final URL
    const finalUrl = `${baseUrl}${path}`;
    
    // Validate URL
    try {
      new URL(finalUrl);
      console.log('[Facebook] Posting link:', finalUrl);
    } catch (urlError) {
      console.error('[Facebook] Invalid URL:', finalUrl, urlError);
      return { success: false, error: 'Invalid URL format' };
    }

    // Build post caption in Bosnian (OLX-style)
    const mileageText = car.mileage ? `\n🛣️ ${car.mileage.toLocaleString()} km` : '';
    const caption = `🚗 ${car.make} ${car.model} ${car.year}${mileageText}\n💰 ${car.price.toLocaleString()} ${car.currency || 'KM'}\n📍 ${car.city}\n\n📞 Kontakt i detalji preko oglasa:\n🔗 ${finalUrl}`;

    // Try photo post first if image URL is provided
    if (imageUrl) {
      try {
        // Validate image URL
        new URL(imageUrl);
        console.log('[Facebook] Attempting photo post with image:', imageUrl);

        const photoApiUrl = `https://graph.facebook.com/v18.0/${pageId}/photos`;
        const photoBody = new URLSearchParams({
          url: imageUrl,
          caption: caption,
          access_token: accessToken,
        });

        const photoResponse = await fetch(photoApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: photoBody.toString(),
        });

        const photoData = await photoResponse.json();

        if (photoResponse.ok && photoData.id) {
          console.log('[Facebook] Photo post created successfully:', photoData.id);
          return { success: true, postId: photoData.id, mode: 'photo' };
        } else {
          const photoErrMsg = photoData.error?.message ?? 'Unknown error';
          const photoErrCode = photoData.error?.code as number | undefined;
          const photoHint =
            photoErrCode === 200 && photoErrMsg.includes('pages_manage_posts')
              ? ' — Token likely missing pages_manage_posts/pages_read_engagement; check /api/admin/facebook/debug'
              : '';
          console.warn(
            `[Facebook] Photo post failed, falling back to text post: ${photoErrMsg}${photoHint}`,
          );
        }
      } catch (imageError) {
        console.warn('[Facebook] Photo post error, falling back to text post:', imageError);
      }
    }

    // Fallback to text post with link
    console.log('[Facebook] Using text post (feed)');
    const feedApiUrl = `https://graph.facebook.com/v18.0/${pageId}/feed`;
    const feedBody = new URLSearchParams({
      message: caption,
      link: finalUrl,
      access_token: accessToken,
    });

    const feedResponse = await fetch(feedApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: feedBody.toString(),
    });

    const feedData = await feedResponse.json();

    if (!feedResponse.ok) {
      const feedErrMsg: string = feedData.error?.message || 'Facebook API error';
      const feedErrCode = feedData.error?.code as number | undefined;
      const feedHint =
        feedErrCode === 200 && feedErrMsg.includes('pages_manage_posts')
          ? ' — Token likely missing pages_manage_posts/pages_read_engagement; check /api/admin/facebook/debug'
          : '';
      console.error('[Facebook] Feed post error:', feedData);
      return {
        success: false,
        error: `${feedErrMsg}${feedHint}`,
      };
    }

    console.log('[Facebook] Feed post created successfully:', feedData.id);
    return {
      success: true,
      postId: feedData.id,
      mode: 'feed',
    };
  } catch (error) {
    console.error('[Facebook] Unexpected error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
