/**
 * DB helpers for instagram_publish_jobs table.
 * All operations use service-role client (bypasses RLS).
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import type { InstagramPublishJob } from '@/types/database';

const MAX_ATTEMPTS = 3;
/** Minimum minutes between retry attempts (cooldown/backoff). */
const COOLDOWN_MINUTES = 2;

// ── Enqueue ───────────────────────────────────────────────────────────────────

/**
 * Enqueue an Instagram publish job for a car.
 * - If no job exists → insert with status='queued'
 * - If job is 'failed' → reset to 'queued' (retry)
 * - If job is 'queued' / 'processing' / 'published' → no-op
 */
export async function enqueueInstagramJob(carId: string): Promise<void> {
  const db = createServiceClient();

  const { data: existing } = await db
    .from('instagram_publish_jobs')
    .select('id, status')
    .eq('car_id', carId)
    .maybeSingle();

  if (!existing) {
    const { error } = await db.from('instagram_publish_jobs').insert({
      car_id: carId,
      status: 'queued',
    });
    if (error) {
      console.error('[InstagramJobs] Failed to insert job:', error.message);
    }
    return;
  }

  if (existing.status === 'failed') {
    const { error } = await db
      .from('instagram_publish_jobs')
      .update({
        status: 'queued',
        last_error: null,
        attempt_count: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    if (error) {
      console.error('[InstagramJobs] Failed to reset job to queued:', error.message);
    }
  }
  // queued / processing / published → no-op
}

// ── Query ─────────────────────────────────────────────────────────────────────

/**
 * Get the Instagram publish job for a specific car.
 * Returns null if no job exists.
 */
export async function getInstagramJobForCar(
  carId: string
): Promise<InstagramPublishJob | null> {
  const db = createServiceClient();
  const { data } = await db
    .from('instagram_publish_jobs')
    .select(
      'id, car_id, status, attempt_count, last_error, ig_media_id, ig_permalink, created_at, updated_at, last_attempt_at'
    )
    .eq('car_id', carId)
    .maybeSingle();
  return (data as InstagramPublishJob | null) ?? null;
}

/**
 * Fetch up to `limit` queued jobs ordered by created_at ASC (oldest first).
 * Applies a cooldown filter: skips jobs attempted within the last COOLDOWN_MINUTES.
 */
export async function getQueuedJobs(limit = 5): Promise<InstagramPublishJob[]> {
  const db = createServiceClient();
  const cooldownCutoff = new Date(Date.now() - COOLDOWN_MINUTES * 60 * 1000).toISOString();

  const { data, error } = await db
    .from('instagram_publish_jobs')
    .select(
      'id, car_id, status, attempt_count, last_error, ig_media_id, ig_permalink, created_at, updated_at, last_attempt_at'
    )
    .eq('status', 'queued')
    // Only pick up jobs that have never been attempted OR cooled down past the cutoff
    .or(`last_attempt_at.is.null,last_attempt_at.lt.${cooldownCutoff}`)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('[InstagramJobs] Failed to fetch queued jobs:', error.message);
    return [];
  }
  return (data as InstagramPublishJob[]) ?? [];
}

// ── Status updates ────────────────────────────────────────────────────────────

export async function markJobProcessing(jobId: string): Promise<void> {
  const db = createServiceClient();
  await db
    .from('instagram_publish_jobs')
    .update({
      status: 'processing',
      last_attempt_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

export async function markJobPublished(
  jobId: string,
  igMediaId: string,
  igPermalink: string | null
): Promise<void> {
  const db = createServiceClient();
  await db
    .from('instagram_publish_jobs')
    .update({
      status: 'published',
      ig_media_id: igMediaId,
      ig_permalink: igPermalink,
      last_error: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

export async function markJobFailed(
  jobId: string,
  attemptCount: number,
  errorMessage: string
): Promise<void> {
  const db = createServiceClient();
  // After MAX_ATTEMPTS the job stays 'failed'; otherwise back to 'queued' for retry
  const nextStatus = attemptCount >= MAX_ATTEMPTS ? 'failed' : 'queued';
  const now = new Date().toISOString();
  await db
    .from('instagram_publish_jobs')
    .update({
      status: nextStatus,
      attempt_count: attemptCount,
      last_error: errorMessage,
      last_attempt_at: now,
      updated_at: now,
    })
    .eq('id', jobId);
}

/**
 * Re-queue a failed job for manual admin retry.
 * Preserves attempt_count (does NOT reset it).
 * Only call after verifying attempt_count < MAX_ATTEMPTS.
 */
export async function requeueFailedJob(jobId: string): Promise<void> {
  const db = createServiceClient();
  await db
    .from('instagram_publish_jobs')
    .update({
      status: 'queued',
      last_error: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

export async function incrementAttemptCount(jobId: string): Promise<number> {
  const db = createServiceClient();
  const { data } = await db
    .from('instagram_publish_jobs')
    .select('attempt_count')
    .eq('id', jobId)
    .single();
  const newCount = ((data as { attempt_count: number } | null)?.attempt_count ?? 0) + 1;
  await db
    .from('instagram_publish_jobs')
    .update({ attempt_count: newCount })
    .eq('id', jobId);
  return newCount;
}

// ── Stale job cleanup ─────────────────────────────────────────────────────────

/**
 * Mark jobs stuck in 'processing' state for longer than `olderThanMinutes` as 'failed'.
 *
 * Safety net for jobs interrupted by server restarts, crashes, or timeout races.
 * Called by the cron fallback endpoint at the start of each run.
 *
 * @param olderThanMinutes  Age threshold in minutes (default: 15)
 * @returns                 Number of jobs marked failed
 */
export async function markStaleProcessingJobsFailed(
  olderThanMinutes = 15
): Promise<number> {
  const db = createServiceClient();
  const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  const { data, error } = await db
    .from('instagram_publish_jobs')
    .update({
      status: 'failed',
      last_error: `Stale processing job — exceeded ${olderThanMinutes}min threshold`,
      updated_at: now,
    })
    .eq('status', 'processing')
    .lt('last_attempt_at', cutoff)
    .select('id');

  if (error) {
    console.error('[InstagramJobs] Failed to mark stale processing jobs:', error.message);
    return 0;
  }

  const count = data?.length ?? 0;
  if (count > 0) {
    console.warn(`[InstagramJobs] Marked ${count} stale processing job(s) as failed`);
  }
  return count;
}

// ── Logging ───────────────────────────────────────────────────────────────────

export async function logInstagramStage(params: {
  jobId: string;
  stage: 'create_container' | 'publish_container' | 'container_status_poll' | 'publish_retry';
  request: Record<string, unknown>;
  response?: Record<string, unknown>;
  error?: string;
}): Promise<void> {
  const db = createServiceClient();
  const { jobId, stage, request, response, error } = params;
  await db.from('instagram_publish_logs').insert({
    job_id: jobId,
    stage,
    request,
    response: response ?? null,
    error: error ?? null,
  });
}
