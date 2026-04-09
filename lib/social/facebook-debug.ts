/**
 * Facebook token diagnostics helper — server-only.
 *
 * Calls the Graph API debug_token endpoint to inspect the current
 * FACEBOOK_PAGE_ACCESS_TOKEN: validity, granted scopes, expiry.
 *
 * Never logs or returns the full token — only masked preview + metadata.
 */
import 'server-only';

const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

/** Scopes required for Page photo + feed posting */
export const REQUIRED_FB_SCOPES = [
  'pages_manage_posts',
  'pages_read_engagement',
] as const;

// ── Types ─────────────────────────────────────────────────────────────────────

interface DebugTokenApiResponse {
  data?: {
    is_valid?: boolean;
    scopes?: string[];
    expires_at?: number;
    app_id?: string;
    type?: string;
    error?: { code: number; message: string };
  };
  error?: { message: string; code?: number };
}

export interface TokenDebugResult {
  is_valid: boolean;
  scopes: string[];
  /** Unix timestamp (0 = never expires) */
  expires_at: number | null;
  app_id: string | null;
  type: string | null;
  /** Populated when required scopes are absent */
  missing_scopes?: string[];
  /** Populated on API or network error */
  error?: string;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Inspect a Facebook Page access token via the Graph API debug_token endpoint.
 * Uses the token as both input_token and access_token (self-inspection).
 *
 * @param token  The trimmed FACEBOOK_PAGE_ACCESS_TOKEN value
 * @returns      Diagnostic result — never includes the raw token
 */
export async function debugFacebookToken(
  token: string,
): Promise<TokenDebugResult> {
  const masked = maskToken(token);

  try {
    const url = new URL(`${GRAPH_BASE}/debug_token`);
    url.searchParams.set('input_token', token);
    url.searchParams.set('access_token', token);

    console.log(`[FB Debug] Inspecting token ${masked}`);

    const res = await fetch(url.toString());
    const json = (await res.json()) as DebugTokenApiResponse;

    // Top-level error (e.g. malformed token)
    if (!res.ok || json.error) {
      return {
        is_valid: false,
        scopes: [],
        expires_at: null,
        app_id: null,
        type: null,
        error: json.error?.message ?? `HTTP ${res.status}`,
      };
    }

    const data = json.data ?? {};

    // Inner error (e.g. expired token)
    if (data.error) {
      return {
        is_valid: false,
        scopes: [],
        expires_at: null,
        app_id: null,
        type: null,
        error: data.error.message,
      };
    }

    const scopes = data.scopes ?? [];
    const missingScopes = REQUIRED_FB_SCOPES.filter((s) => !scopes.includes(s));

    return {
      is_valid: data.is_valid ?? false,
      scopes,
      expires_at: data.expires_at ?? null,
      app_id: data.app_id ?? null,
      type: data.type ?? null,
      ...(missingScopes.length > 0 ? { missing_scopes: missingScopes } : {}),
    };
  } catch (err) {
    console.error(`[FB Debug] Network error inspecting token ${masked}:`, err);
    return {
      is_valid: false,
      scopes: [],
      expires_at: null,
      app_id: null,
      type: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ── Internal helpers ──────────────────────────────────────────────────────────

/** Return a safe masked preview: first 6 + last 4 chars */
function maskToken(token: string): string {
  if (token.length <= 10) return '(too short to mask)';
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
}
