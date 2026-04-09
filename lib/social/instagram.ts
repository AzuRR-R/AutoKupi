/**
 * Instagram Graph API publish service — server-only.
 * Implements the 2-step container → publish flow.
 * Supports IMAGE and REELS media types.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import type { PlatformIntegration } from '@/types/database';

// ── Config ────────────────────────────────────────────────────────────────────

const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

// ── Types ─────────────────────────────────────────────────────────────────────

/** Raw Graph API response shape (success or error) */
interface GraphApiResponse {
  id?: string;
  error?: {
    message: string;
    type: string;
    code: number;
    fbtrace_id?: string;
  };
}

export type InstagramMediaType = 'IMAGE' | 'REELS';

export interface CreateContainerParams {
  igUserId: string;
  token: string;
  caption: string;
  mediaType: InstagramMediaType;
  /** Required when mediaType === 'IMAGE' */
  imageUrl?: string;
  /** Required when mediaType === 'REELS' */
  videoUrl?: string;
}

export interface CreateContainerResult {
  creationId: string;
  raw: GraphApiResponse;
}

export interface PublishContainerResult {
  mediaId: string;
  raw: GraphApiResponse;
}

interface CarForCaption {
  make: string;
  model: string;
  year: number;
  price: number;
  currency: string;
  city: string;
  mileage: number | null;
  public_slug: string;
}

// ── Integration loader ────────────────────────────────────────────────────────

/**
 * Load the stored Instagram integration from DB (service-role only).
 * Returns null if not yet connected.
 */
export async function getInstagramIntegration(): Promise<Omit<PlatformIntegration, 'access_token'> & { access_token: string } | null> {
  const db = createServiceClient();
  const { data, error } = await db
    .from('platform_integrations')
    .select('id, provider, page_id, ig_user_id, access_token, token_expires_at, created_at, updated_at')
    .eq('provider', 'instagram')
    .maybeSingle();

  if (error) {
    console.error('[Instagram] Failed to load integration:', error.message);
    return null;
  }
  return data ?? null;
}

// ── Graph API helpers ─────────────────────────────────────────────────────────

/**
 * Step 1: Create a media container on Instagram.
 * For REELS: pass videoUrl + mediaType='REELS'
 * For IMAGE: pass imageUrl + mediaType='IMAGE'
 * Throws on API error.
 */
export async function createMediaContainer(
  params: CreateContainerParams
): Promise<CreateContainerResult> {
  const { igUserId, token, caption, mediaType, imageUrl, videoUrl } = params;

  const body: Record<string, string> = {
    caption,
    media_type: mediaType,
    access_token: token,
  };

  if (mediaType === 'REELS') {
    if (!videoUrl) throw new Error('[Instagram] videoUrl required for REELS');
    body.video_url = videoUrl;
    body.share_to_feed = 'true';
  } else {
    if (!imageUrl) throw new Error('[Instagram] imageUrl required for IMAGE');
    body.image_url = imageUrl;
  }

  const res = await fetch(`${GRAPH_BASE}/${igUserId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });

  const raw = (await res.json()) as GraphApiResponse;

  if (!res.ok || !raw.id) {
    const msg = raw.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`[Instagram] createMediaContainer failed: ${msg}`);
  }

  return { creationId: raw.id, raw };
}

/**
 * Step 2: Publish a previously created container.
 * Throws on API error.
 */
export async function publishContainer(params: {
  igUserId: string;
  token: string;
  creationId: string;
}): Promise<PublishContainerResult> {
  const { igUserId, token, creationId } = params;

  const res = await fetch(`${GRAPH_BASE}/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      creation_id: creationId,
      access_token: token,
    }),
  });

  const raw = (await res.json()) as GraphApiResponse;

  if (!res.ok || !raw.id) {
    const msg = raw.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`[Instagram] publishContainer failed: ${msg}`);
  }

  return { mediaId: raw.id, raw };
}

/**
 * Fetch the permalink for a published media object.
 * Returns null on failure (non-critical).
 */
export async function fetchPermalink(params: {
  mediaId: string;
  token: string;
}): Promise<string | null> {
  try {
    const { mediaId, token } = params;
    const res = await fetch(
      `${GRAPH_BASE}/${mediaId}?fields=permalink&access_token=${encodeURIComponent(token)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { permalink?: string };
    return data.permalink ?? null;
  } catch {
    return null;
  }
}

// ── Container readiness polling ───────────────────────────────────────────────

/**
 * Known IG container status codes returned by the status_code field.
 * Reference: https://developers.facebook.com/docs/instagram-api/reference/ig-media
 */
export type ContainerStatusCode =
  | 'IN_PROGRESS'  // still processing — keep polling
  | 'FINISHED'     // ready to publish
  | 'ERROR'        // processing failed (permanent — stop polling)
  | 'EXPIRED'      // container too old (permanent — stop polling)
  | 'PUBLISHED';   // already published

/** Terminal error states — stop polling immediately on these. */
const TERMINAL_ERROR_STATES = new Set<string>(['ERROR', 'EXPIRED']);

export interface WaitForContainerReadyResult {
  lastStatusCode: string;
  pollCount: number;
}

/**
 * Query the processing status of a media container.
 * GET /{creation_id}?fields=status_code&access_token=...
 * Never logs the access token.
 * Throws on HTTP error.
 */
export async function getContainerStatus(params: {
  creationId: string;
  token: string;
}): Promise<{ statusCode: string; raw: Record<string, unknown> }> {
  const { creationId, token } = params;
  const res = await fetch(
    `${GRAPH_BASE}/${creationId}?fields=status_code&access_token=${encodeURIComponent(token)}`
  );
  const raw = (await res.json()) as GraphApiResponse & { status_code?: string };

  if (!res.ok) {
    const msg = raw.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`[Instagram] getContainerStatus failed: ${msg}`);
  }

  return {
    statusCode: raw.status_code ?? 'UNKNOWN',
    raw: raw as Record<string, unknown>,
  };
}

/**
 * Poll container status until FINISHED, a terminal error state, or timeout.
 *
 * WHY: IG containers need processing time before they can be published.
 * Calling publishContainer too early causes "Media ID is not available".
 * Polling ensures we only publish when the container is truly ready.
 *
 * Status flow: IN_PROGRESS → FINISHED (success) | ERROR/EXPIRED (failure)
 *
 * @param pollIntervalMs  Delay between polls in ms (default: 2000)
 * @param maxWaitMs       Maximum total polling time in ms (default: 15000)
 * @returns               { lastStatusCode, pollCount } for logging
 * @throws                On terminal error state (ERROR/EXPIRED) or timeout
 */
export async function waitForContainerReady(params: {
  creationId: string;
  token: string;
  pollIntervalMs?: number;
  maxWaitMs?: number;
}): Promise<WaitForContainerReadyResult> {
  const {
    creationId,
    token,
    pollIntervalMs = 2_000,
    maxWaitMs = 15_000,
  } = params;

  const deadline = Date.now() + maxWaitMs;
  let pollCount = 0;
  let lastStatusCode = 'UNKNOWN';

  while (Date.now() < deadline) {
    pollCount++;
    const { statusCode } = await getContainerStatus({ creationId, token });
    lastStatusCode = statusCode;

    console.log(
      `[Instagram] Container ${creationId} status_code=${statusCode} (poll #${pollCount})`
    );

    if (statusCode === 'FINISHED') {
      return { lastStatusCode, pollCount };
    }

    if (TERMINAL_ERROR_STATES.has(statusCode)) {
      throw new Error(
        `[Instagram] Container ${creationId} reached terminal error state: ${statusCode}`
      );
    }

    // IN_PROGRESS or unknown — wait before next poll
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise<void>((resolve) =>
      setTimeout(resolve, Math.min(pollIntervalMs, remaining))
    );
  }

  throw new Error(
    `[Instagram] Container ${creationId} not ready after ${maxWaitMs}ms (last status: ${lastStatusCode})`
  );
}

// ── Caption builder ───────────────────────────────────────────────────────────

/**
 * Build a Bosnian-language Instagram caption for a car listing.
 * Keeps it concise and OLX-style.
 */
export function buildCaption(car: CarForCaption): string {
  const rawBase =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.PUBLIC_SITE_URL ??
    'https://yoursite.com';
  const baseUrl = rawBase.replace(/\/+$/, '');
  const url = `${baseUrl}/cars/${car.public_slug}`;

  const mileageText = car.mileage
    ? `\n🛣️ ${car.mileage.toLocaleString('bs-BA')} km`
    : '';

  return [
    `🚗 ${car.make} ${car.model} ${car.year}`,
    `💰 ${car.price.toLocaleString('bs-BA')} ${car.currency}`,
    `📍 ${car.city}${mileageText}`,
    '',
    '📞 Kontakt i detalji oglasa:',
    `🔗 ${url}`,
    '',
    '#automobili #prodaja #auto #bosna #oglas #vozila',
  ].join('\n');
}
