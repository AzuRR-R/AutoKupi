'use server';

import { createClient } from '@/lib/supabase/server';
import { getInstagramJobForCar, requeueFailedJob } from '@/lib/db/instagram-jobs';
import { revalidatePath } from 'next/cache';

const MAX_ATTEMPTS = 3;

/**
 * Re-queue a failed Instagram publish job so the cron picks it up again.
 * - Admin-only: verifies the caller is authenticated.
 * - Preserves attempt_count (does NOT reset it).
 * - Blocked when attempt_count >= MAX_ATTEMPTS.
 */
export async function retryInstagramJobAction(carId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Niste prijavljeni' };
    }

    const job = await getInstagramJobForCar(carId);

    if (!job) {
      return { success: false, error: 'Posao nije pronađen' };
    }

    if (job.status !== 'failed') {
      return { success: false, error: 'Posao nije u statusu greške' };
    }

    if (job.attempt_count >= MAX_ATTEMPTS) {
      return { success: false, error: 'Dostignut maksimalan broj pokušaja (3/3)' };
    }

    await requeueFailedJob(job.id);

    revalidatePath(`/admin/cars/${carId}`);
    return { success: true };
  } catch (err) {
    console.error('[IG Actions] retryInstagramJob error:', err instanceof Error ? err.message : String(err));
    return { success: false, error: 'Greška pri ponovnom pokretanju' };
  }
}
