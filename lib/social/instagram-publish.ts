/**
 * Instagram immediate publish — server-only.
 *
 * publishInstagramNow() executes the full IG publish pipeline synchronously
 * within the publishUserCar() flow. No cron dependency for normal operations.
 *
 * Flow:
 *   idempotency check → upsert job (processing) → ensureIgSafeImage
 *   → createMediaContainer → waitForContainerReady (polling)
 *   → publishContainer (with retry) → fetchPermalink
 *   → mark job published/failed → write publish_logs (stage: ig_publish)
 *
 * Timeout: 45 seconds (increased from 13s to accommodate container readiness
 * polling up to 15s + publish retries up to 7s + image processing ~10s).
 * Never throws — all errors are caught and returned as { success: false }.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import {
  getInstagramIntegration,
  createMediaContainer,
  publishContainer,
  fetchPermalink,
  buildCaption,
  waitForContainerReady,
} from '@/lib/social/instagram';
import {
  getInstagramJobForCar,
  logInstagramStage,
} from '@/lib/db/instagram-jobs';
import { ensureIgSafeImage } from '@/lib/storage/ig-image';

// ── Constants ─────────────────────────────────────────────────────────────────

/**
 * Hard timeout for the entire IG publish pipeline (ms).
 * Must accommodate: ensureIgSafeImage (~10s) + createMediaContainer (~3s)
 * + waitForContainerReady (up to 15s) + publishContainer retries (up to 7s)
 * + fetchPermalink (~1s) = ~36s worst case. Set to 45s for headroom.
 */
const IG_PUBLISH_TIMEOUT_MS = 45_000;

/** Max retries for transient publishContainer errors (e.g. "Media ID is not available"). */
const MAX_PUBLISH_RETRIES = 3;

/** Exponential backoff delays between publish retries (ms). */
const PUBLISH_BACKOFF_MS = [1_000, 2_000, 4_000] as const;

// ── Types ─────────────────────────────────────────────────────────────────────

interface CarRow {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  currency: string;
  city: string;
  mileage: number | null;
  public_slug: string;
  cover_image_url: string | null;
  video_url: string | null;
}

export interface PublishInstagramNowResult {
  success: boolean;
  igMediaId?: string;
  igPermalink?: string | null;
  /** Human-readable error message when success=false */
  error?: string;
  /** True when the pipeline was aborted due to the 13s timeout */
  timedOut?: boolean;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Publish a car to Instagram immediately (synchronous in the publish flow).
 *
 * Idempotency:
 *   - status='published' with ig_media_id → return early (no duplicate post).
 *   - status='failed' or 'queued' or 'processing' → retry.
 *   - No job row → create new.
 *
 * Failure handling:
 *   - On any error (including timeout): status is set to 'failed' (never back to 'queued').
 *   - Admin must manually re-queue via admin UI to retry.
 *   - Compare-and-set guards prevent stale writes after timeout races.
 *
 * @returns PublishInstagramNowResult — never throws.
 */
export async function publishInstagramNow(carId: string): Promise<PublishInstagramNowResult> {
  const db = createServiceClient();

  try {
    // ── Idempotency check ──────────────────────────────────────────────────
    const existingJob = await getInstagramJobForCar(carId);

    if (existingJob?.status === 'published' && existingJob.ig_media_id) {
      console.log(
        `[IG Publish] Car ${carId} already published on Instagram (idempotent), skipping`
      );
      return {
        success: true,
        igMediaId: existingJob.ig_media_id,
        igPermalink: existingJob.ig_permalink,
      };
    }

    // ── Upsert job row → 'processing' ─────────────────────────────────────
    let jobId: string;
    const now = new Date().toISOString();

    if (!existingJob) {
      // No prior job — insert fresh row
      const { data: newJob, error: insertError } = await db
        .from('instagram_publish_jobs')
        .insert({
          car_id: carId,
          status: 'processing',
          attempt_count: 1,
          last_attempt_at: now,
          updated_at: now,
        })
        .select('id')
        .single();

      if (insertError || !newJob) {
        const msg = `Failed to create instagram_publish_jobs row: ${insertError?.message ?? 'unknown'}`;
        console.error(`[IG Publish] ${msg}`);
        return { success: false, error: msg };
      }
      jobId = (newJob as { id: string }).id;
    } else {
      // Existing job (queued / failed / processing) — reset to processing + bump attempt count
      jobId = existingJob.id;
      const newAttemptCount = (existingJob.attempt_count ?? 0) + 1;
      await db
        .from('instagram_publish_jobs')
        .update({
          status: 'processing',
          attempt_count: newAttemptCount,
          last_attempt_at: now,
          updated_at: now,
        })
        .eq('id', jobId);
    }

    // ── Race: pipeline vs 45s timeout ─────────────────────────────────────
    const pipelinePromise = _runPipeline(carId, jobId, db);
    const timeoutPromise = new Promise<PublishInstagramNowResult>((resolve) =>
      setTimeout(
        () =>
          resolve({
            success: false,
            error: 'IG publish timed out after 45s',
            timedOut: true,
          }),
        IG_PUBLISH_TIMEOUT_MS
      )
    );

    const result = await Promise.race([pipelinePromise, timeoutPromise]);

    if (!result.success) {
      // Mark failed only if job is still 'processing' (compare-and-set guard).
      // This prevents a late-arriving pipeline result from being overwritten,
      // and prevents a timeout from overwriting a successful concurrent write.
      await _markFailedIfProcessing(jobId, result.error ?? 'Unknown error', db);
      await _writePublishLog(carId, false, result.error ?? 'Unknown error', db);
    }

    return result;
  } catch (outerErr) {
    // Safety net — should never reach here since _runPipeline catches internally
    const msg = outerErr instanceof Error ? outerErr.message : String(outerErr);
    console.error(`[IG Publish] Unexpected outer error for car ${carId}:`, msg);
    return { success: false, error: msg };
  }
}

// ── Pipeline ──────────────────────────────────────────────────────────────────

/**
 * Execute the full IG publish pipeline for a single car.
 * On success: marks job 'published' + writes publish_log ok=true.
 * On failure: returns { success: false, error } — caller handles DB updates.
 * Never throws.
 */
async function _runPipeline(
  carId: string,
  jobId: string,
  db: ReturnType<typeof createServiceClient>
): Promise<PublishInstagramNowResult> {
  try {
    // ── Load Instagram integration ────────────────────────────────────────
    const integration = await getInstagramIntegration();
    if (!integration) {
      throw new Error('Instagram integracija nije pronađena ili nije konfigurisana');
    }
    const { ig_user_id: igUserIdRaw, access_token: token } = integration;
    if (!igUserIdRaw) {
      throw new Error('Instagram integracija nema ig_user_id — provjerite konfiguraciju');
    }
    const igUserId: string = igUserIdRaw;

    // ── Load car data ─────────────────────────────────────────────────────
    const { data: car, error: carError } = await db
      .from('cars')
      .select(
        'id, make, model, year, price, currency, city, mileage, public_slug, cover_image_url, video_url'
      )
      .eq('id', carId)
      .single();

    if (carError || !car) {
      throw new Error(`Car not found: ${carError?.message ?? 'unknown'}`);
    }

    const carRow = car as CarRow;

    // ── Decide media type ─────────────────────────────────────────────────
    const hasVideo = !!carRow.video_url;
    const mediaType: 'IMAGE' | 'REELS' = hasVideo ? 'REELS' : 'IMAGE';

    if (!hasVideo && !carRow.cover_image_url) {
      throw new Error('Nema slike ni videa za objavu na Instagramu');
    }

    // ── Normalize image to IG-safe aspect ratio (IMAGE only) ─────────────
    // ensureIgSafeImage is idempotent: reuses existing ig_cover.jpg if present.
    if (!hasVideo) {
      const igSafeUrl = await ensureIgSafeImage(carId, carRow.cover_image_url!);
      if (!igSafeUrl) {
        throw new Error(
          'Nije moguće generisati IG-safe sliku (aspect ratio normalization failed)'
        );
      }
      carRow.cover_image_url = igSafeUrl;
    }

    const caption = buildCaption({
      make: carRow.make,
      model: carRow.model,
      year: carRow.year,
      price: carRow.price,
      currency: carRow.currency,
      city: carRow.city,
      mileage: carRow.mileage,
      public_slug: carRow.public_slug,
    });

    // ── Stage 1: Create media container ──────────────────────────────────
    console.log(`[IG Publish] [${carId}] Creating ${mediaType} container`);

    const containerParams = {
      igUserId,
      token,
      caption,
      mediaType,
      ...(hasVideo
        ? { videoUrl: carRow.video_url! }
        : { imageUrl: carRow.cover_image_url! }),
    };

    let creationId: string;
    let containerRaw: Record<string, unknown>;

    try {
      const containerResult = await createMediaContainer(containerParams);
      creationId = containerResult.creationId;
      containerRaw = containerResult.raw as Record<string, unknown>;
    } catch (containerErr) {
      const errMsg =
        containerErr instanceof Error ? containerErr.message : String(containerErr);
      await logInstagramStage({
        jobId,
        stage: 'create_container',
        request: { ig_user_id: igUserId, media_type: mediaType, has_video: hasVideo },
        error: errMsg,
      });
      throw containerErr;
    }

    await logInstagramStage({
      jobId,
      stage: 'create_container',
      request: { ig_user_id: igUserId, media_type: mediaType, has_video: hasVideo },
      response: containerRaw,
    });

    // ── Stage 1.5: Wait for container to be ready (readiness polling) ─────
    // Prevents "Media ID is not available" by ensuring IG has finished
    // processing the container before we attempt to publish it.
    console.log(`[IG Publish] [${carId}] Waiting for container ${creationId} to be ready`);

    let pollResult: { lastStatusCode: string; pollCount: number };
    try {
      pollResult = await waitForContainerReady({ creationId, token });
      console.log(
        `[IG Publish] [${carId}] Container ready after ${pollResult.pollCount} poll(s)` +
          ` (status=${pollResult.lastStatusCode})`
      );
    } catch (pollErr) {
      const errMsg = pollErr instanceof Error ? pollErr.message : String(pollErr);
      await logInstagramStage({
        jobId,
        stage: 'container_status_poll',
        request: { creation_id: creationId },
        error: errMsg,
      });
      throw pollErr;
    }

    await logInstagramStage({
      jobId,
      stage: 'container_status_poll',
      request: { creation_id: creationId },
      response: {
        status_code: pollResult.lastStatusCode,
        poll_count: pollResult.pollCount,
      },
    });

    // ── Stage 2: Publish container (with retry for transient errors) ──────
    // Retries up to MAX_PUBLISH_RETRIES times with exponential backoff.
    // Only retries on transient errors (e.g. "Media ID is not available").
    // Permanent errors (auth, permissions) are not retried.
    console.log(`[IG Publish] [${carId}] Publishing container ${creationId}`);

    let mediaId!: string;
    let publishRaw!: Record<string, unknown>;
    let publishAttempt = 0;

    while (publishAttempt < MAX_PUBLISH_RETRIES) {
      publishAttempt++;
      try {
        const publishResult = await publishContainer({ igUserId, token, creationId });
        mediaId = publishResult.mediaId;
        publishRaw = publishResult.raw as Record<string, unknown>;
        break; // success — exit retry loop
      } catch (publishErr) {
        const errMsg =
          publishErr instanceof Error ? publishErr.message : String(publishErr);
        const isTransient = _isTransientPublishError(errMsg);

        if (publishAttempt > 1) {
          // Log each retry attempt (attempt 1 is the initial try, not a retry)
          await logInstagramStage({
            jobId,
            stage: 'publish_retry',
            request: {
              creation_id: creationId,
              attempt: publishAttempt,
              is_transient: isTransient,
            },
            error: errMsg,
          });
        }

        if (!isTransient || publishAttempt >= MAX_PUBLISH_RETRIES) {
          // Permanent error or exhausted retries — log final failure and propagate
          await logInstagramStage({
            jobId,
            stage: 'publish_container',
            request: { creation_id: creationId, ig_user_id: igUserId },
            error: errMsg,
          });
          throw publishErr;
        }

        const backoffMs = PUBLISH_BACKOFF_MS[publishAttempt - 1] ?? 4_000;
        console.warn(
          `[IG Publish] [${carId}] publishContainer attempt ${publishAttempt} failed` +
            ` (transient), retrying in ${backoffMs}ms: ${errMsg}`
        );
        await new Promise<void>((resolve) => setTimeout(resolve, backoffMs));
      }
    }

    await logInstagramStage({
      jobId,
      stage: 'publish_container',
      request: { creation_id: creationId, ig_user_id: igUserId },
      response: publishRaw,
    });

    // ── Fetch permalink (best-effort, non-blocking) ───────────────────────
    const permalink = await fetchPermalink({ mediaId, token });

    // ── Mark job published (compare-and-set: only if still 'processing') ─
    await _markPublishedIfProcessing(jobId, mediaId, permalink, db);

    // ── Write to publish_logs (matches fb_publish logging style) ─────────
    await _writePublishLog(
      carId,
      true,
      `Posted to Instagram: mediaId=${mediaId}${permalink ? ` permalink=${permalink}` : ''}`,
      db,
      { media_id: mediaId, permalink, media_type: mediaType }
    );

    console.log(
      `[IG Publish] [${carId}] Published ✓ mediaId=${mediaId} permalink=${permalink ?? 'n/a'}`
    );

    return { success: true, igMediaId: mediaId, igPermalink: permalink };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(`[IG Publish] [${carId}] Pipeline failed:`, errMsg);
    return { success: false, error: errMsg };
  }
}

// ── DB helpers (compare-and-set guards) ──────────────────────────────────────

/**
 * Mark job as 'published' only if it is still in 'processing' state.
 * Prevents a late-arriving pipeline result from overwriting a timeout-triggered 'failed'.
 */
async function _markPublishedIfProcessing(
  jobId: string,
  igMediaId: string,
  igPermalink: string | null,
  db: ReturnType<typeof createServiceClient>
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await db
    .from('instagram_publish_jobs')
    .update({
      status: 'published',
      ig_media_id: igMediaId,
      ig_permalink: igPermalink,
      last_error: null,
      updated_at: now,
    })
    .eq('id', jobId)
    .eq('status', 'processing'); // compare-and-set guard

  if (error) {
    console.error('[IG Publish] Failed to mark job published:', error.message);
  }
}

/**
 * Mark job as 'failed' only if it is still in 'processing' state.
 * Always sets to 'failed' (never back to 'queued') — admin must manually retry.
 * Compare-and-set guard prevents overwriting a concurrent successful publish.
 */
async function _markFailedIfProcessing(
  jobId: string,
  errorMessage: string,
  db: ReturnType<typeof createServiceClient>
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await db
    .from('instagram_publish_jobs')
    .update({
      status: 'failed',
      last_error: errorMessage,
      last_attempt_at: now,
      updated_at: now,
    })
    .eq('id', jobId)
    .eq('status', 'processing'); // compare-and-set guard

  if (error) {
    console.error('[IG Publish] Failed to mark job failed:', error.message);
  }
}

// ── Retry helpers ─────────────────────────────────────────────────────────────

/**
 * Returns true for transient IG publish errors that are safe to retry.
 *
 * Transient (retry):
 *   - "Media ID is not available" — container not yet indexed by IG
 *   - HTTP 5xx — IG server errors
 *   - Network/timeout errors
 *   - "Please try again" — IG generic retry hint
 *
 * Permanent (do NOT retry):
 *   - OAuthException — token issues
 *   - Permission errors
 *   - Invalid parameter / bad request
 *   - Resource not found
 */
function _isTransientPublishError(errorMessage: string): boolean {
  const lower = errorMessage.toLowerCase();

  // Permanent errors — check first, takes priority
  const permanentPatterns = [
    'oauthexception',
    'invalid oauth',
    'permission',
    'access_token',
    'invalid parameter',
    'does not exist',
    'unsupported',
    'not allowed',
    'bad request',
  ];
  if (permanentPatterns.some((p) => lower.includes(p))) return false;

  // Known transient patterns — safe to retry
  const transientPatterns = [
    'media id is not available',
    'please try again',
    'temporarily unavailable',
    'internal server error',
    'service temporarily',
    'http 5',       // catches HTTP 500, 502, 503, 504
    'network',
    'timeout',
    'econnreset',
    'econnrefused',
    'socket hang up',
  ];
  return transientPatterns.some((p) => lower.includes(p));
}

/**
 * Write a publish_log entry for the ig_publish stage.
 * Uses service-role client directly — matches the fb_publish logging pattern
 * in publishUserCar() (serviceClient.from('publish_logs').insert(...)).
 * Non-critical: errors are logged but never propagated.
 */
async function _writePublishLog(
  carId: string,
  ok: boolean,
  message: string,
  db: ReturnType<typeof createServiceClient>,
  raw?: Record<string, unknown>
): Promise<void> {
  try {
    await db.from('publish_logs').insert({
      car_id: carId,
      stage: 'ig_publish',
      ok,
      message,
      raw: raw ?? null,
    });
  } catch (logErr) {
    console.error(
      '[IG Publish] Failed to write publish_log:',
      logErr instanceof Error ? logErr.message : String(logErr)
    );
  }
}
