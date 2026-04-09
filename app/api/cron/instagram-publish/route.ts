// Fallback/manual retry endpoint; normal flow publishes IG immediately in publishUserCar.
//
// This cron endpoint is NO LONGER required for normal Instagram publishing.
// publishUserCar() calls publishInstagramNow() directly and synchronously.
//
// Use this endpoint only for:
//   1. Manual retry of jobs that failed in the immediate publish flow.
//      (Admin re-queues a failed job via the admin UI → status becomes 'queued'
//       → this cron picks it up on next run.)
//   2. Cleanup of stale 'processing' jobs left by interrupted server processes.
//
// To trigger manually:
//   curl -X GET https://<domain>/api/cron/instagram-publish \
//        -H "Authorization: Bearer <CRON_SECRET>"

import { NextRequest, NextResponse } from 'next/server';
import { getInstagramIntegration } from '@/lib/social/instagram';
import { getQueuedJobs, markStaleProcessingJobsFailed } from '@/lib/db/instagram-jobs';
import { publishInstagramNow } from '@/lib/social/instagram-publish';

const BATCH_SIZE = 5;
/** Jobs stuck in 'processing' longer than this are considered stale and marked failed. */
const STALE_PROCESSING_MINUTES = 15;

/**
 * GET /api/cron/instagram-publish
 *
 * Protected by: Authorization: Bearer <CRON_SECRET>
 *
 * 1. Marks stale 'processing' jobs (>15 min) as 'failed' (safety net).
 * 2. Picks up to BATCH_SIZE 'queued' jobs (manually re-queued by admin after failure).
 * 3. For each queued job: calls publishInstagramNow() — same pipeline as immediate publish.
 *
 * Does NOT auto-retry 'failed' jobs. Admin must explicitly re-queue via admin UI.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  // ── Auth guard ──────────────────────────────────────────────────────────────
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error('[IG Cron] CRON_SECRET not configured');
    return NextResponse.json({ error: 'Cron nije konfigurisan' }, { status: 500 });
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (bearerToken !== cronSecret) {
    return NextResponse.json({ error: 'Neautorizovan pristup' }, { status: 401 });
  }

  // ── Step 1: Clean up stale 'processing' jobs ────────────────────────────────
  const staleCount = await markStaleProcessingJobsFailed(STALE_PROCESSING_MINUTES);

  // ── Step 2: Early exit if no Instagram integration ──────────────────────────
  const integration = await getInstagramIntegration();
  if (!integration) {
    console.warn('[IG Cron] No Instagram integration found — skipping');
    return NextResponse.json({
      processed: 0,
      stale_cleaned: staleCount,
      message: 'Instagram integracija nije pronađena',
    });
  }

  // ── Step 3: Fetch manually-queued jobs ─────────────────────────────────────
  // Only 'queued' status — these are jobs explicitly re-queued by admin after failure.
  // 'failed' jobs are NOT auto-retried; admin must re-queue them first.
  const jobs = await getQueuedJobs(BATCH_SIZE);

  if (jobs.length === 0) {
    return NextResponse.json({
      processed: 0,
      stale_cleaned: staleCount,
      message: 'Nema poslova u redu',
    });
  }

  console.log(`[IG Cron] Processing ${jobs.length} queued job(s) (manual retry)`);

  // ── Step 4: Process each queued job via shared pipeline ────────────────────
  const results: Array<{ carId: string; status: string; error?: string; timedOut?: boolean }> = [];

  for (const job of jobs) {
    const { car_id: carId } = job;
    console.log(`[IG Cron] Retrying car ${carId} via publishInstagramNow`);

    // publishInstagramNow handles idempotency, job upsert, pipeline, logging.
    // It never throws — failures are recorded in instagram_publish_jobs + publish_logs.
    const result = await publishInstagramNow(carId);

    results.push({
      carId,
      status: result.success ? 'published' : 'failed',
      ...(result.error ? { error: result.error } : {}),
      ...(result.timedOut ? { timedOut: true } : {}),
    });

    if (result.success) {
      console.log(`[IG Cron] [${carId}] Retry succeeded ✓ mediaId=${result.igMediaId}`);
    } else {
      console.error(
        `[IG Cron] [${carId}] Retry failed:`,
        result.timedOut ? 'timed out' : result.error
      );
    }
  }

  return NextResponse.json({
    processed: jobs.length,
    stale_cleaned: staleCount,
    results,
  });
}
