'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { checkCarOwnership } from '@/lib/db/user-cars';
import { postCarToFacebookPage } from '@/lib/social/facebook';
import { publishInstagramNow } from '@/lib/social/instagram-publish';

/**
 * Publish a car listing.
 * Requirements:
 *  - User must be authenticated
 *  - User must own the car
 *  - User must have a verified phone (profiles.phone_verified_at)
 * On success:
 *  - Sets cars.status = 'published'
 *  - Runs Facebook autopost (non-blocking, idempotent via publish_logs)
 */
export async function publishUserCar(carId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // 1. Auth check
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Morate biti prijavljeni' };
    }

    // 2. Ownership check
    const isOwner = await checkCarOwnership(carId, user.id);
    if (!isOwner) {
      return { success: false, error: 'Nemate dozvolu za objavu ovog oglasa' };
    }

    // Service role client — used for phone check, car update, FB logs, IG jobs
    const serviceClient = createServiceClient();

    // 3. Phone verification check — skipped when PHONE_VERIFICATION_ENABLED !== "true"
    const phoneVerifyEnabled = process.env.PHONE_VERIFICATION_ENABLED === 'true';
    if (phoneVerifyEnabled) {
      const { data: profile } = await serviceClient
        .from('profiles')
        .select('phone_verified_at')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.phone_verified_at) {
        return { success: false, error: 'PHONE_NOT_VERIFIED' };
      }
    }

    // 4. Set status = 'published' and fetch car data in one query
    const { data: car, error: updateError } = await serviceClient
      .from('cars')
      .update({ status: 'published', updated_at: new Date().toISOString() })
      .eq('id', carId)
      .select('make, model, year, price, currency, city, mileage, public_slug, cover_image_url')
      .single();

    if (updateError || !car) {
      console.error('[Publish] Error updating car status:', updateError?.message);
      return { success: false, error: 'Greška pri objavi oglasa' };
    }

    // 5. Facebook autopost (non-blocking — never fail publish on FB error)
    try {
      // Idempotency: skip if already posted successfully
      const { data: existingLogs } = await serviceClient
        .from('publish_logs')
        .select('id')
        .eq('car_id', carId)
        .eq('stage', 'fb_publish')
        .eq('ok', true)
        .limit(1);

      if (existingLogs && existingLogs.length > 0) {
        console.log('[Facebook] Already posted, skipping (idempotent)');
      } else {
        // Fetch first uploaded image (sorted by sort_order)
        const { data: images } = await serviceClient
          .from('car_images')
          .select('public_url')
          .eq('car_id', carId)
          .order('sort_order', { ascending: true })
          .limit(1);

        const firstImageUrl = images?.[0]?.public_url ?? undefined;

        if (firstImageUrl) {
          console.log('[Facebook] Using image for post:', firstImageUrl);
        } else {
          console.log('[Facebook] No image found, will use text post');
        }

        const fbResult = await postCarToFacebookPage(
          {
            make: car.make,
            model: car.model,
            year: car.year,
            price: car.price,
            currency: car.currency,
            city: car.city,
            slug: car.public_slug,
            mileage: car.mileage,
            coverImageUrl: car.cover_image_url,
          },
          firstImageUrl
        );

        const isSuccess =
          fbResult.success &&
          !!fbResult.postId &&
          fbResult.postId !== 'disabled';

        await serviceClient.from('publish_logs').insert({
          car_id: carId,
          stage: 'fb_publish',
          ok: isSuccess,
          message: isSuccess
            ? `Posted to Facebook Page (${fbResult.mode ?? 'feed'}): ${fbResult.postId}`
            : `Failed: ${fbResult.error ?? 'unknown'}`,
          raw: {
            post_id: fbResult.postId,
            mode: fbResult.mode,
            error: fbResult.error,
          },
        });

        if (isSuccess) {
          console.log(
            '[Facebook] Posted mode=' + fbResult.mode + ' postId=' + fbResult.postId
          );
        } else if (fbResult.postId === 'disabled') {
          console.log('[Facebook] Autopost disabled, skipping');
        } else {
          console.error('[Facebook] Post failed:', fbResult.error);
        }
      }
    } catch (fbError) {
      // Non-blocking: log but don't fail publish
      console.error(
        '[Facebook] Autopost exception:',
        fbError instanceof Error ? fbError.message : String(fbError)
      );
      try {
        await serviceClient.from('publish_logs').insert({
          car_id: carId,
          stage: 'fb_publish',
          ok: false,
          message: `Exception: ${fbError instanceof Error ? fbError.message : 'unknown'}`,
          raw: { error: String(fbError) },
        });
      } catch {
        // Ignore log errors
      }
    }

    // 6. Instagram immediate publish (non-blocking — never fail publish on IG error)
    // publishInstagramNow handles its own error catching and never throws.
    try {
      const igResult = await publishInstagramNow(carId);
      if (igResult.success) {
        console.log(
          '[Publish] Instagram published immediately for car:',
          carId,
          'mediaId:',
          igResult.igMediaId
        );
      } else {
        // IG failure is non-fatal: car is published on web + Facebook regardless.
        // Failure is already recorded in instagram_publish_jobs + publish_logs.
        console.warn(
          '[Publish] Instagram publish failed (non-fatal) for car:',
          carId,
          igResult.timedOut ? '— timed out' : `— ${igResult.error}`
        );
      }
    } catch (igError) {
      // Safety net: publishInstagramNow should never throw, but guard anyway
      console.error(
        '[Publish] Unexpected Instagram publish exception:',
        igError instanceof Error ? igError.message : String(igError)
      );
    }

    // 7. Revalidate pages
    revalidatePath('/');
    revalidatePath('/my');
    revalidatePath(`/cars/${car.public_slug}`);

    return { success: true };
  } catch (error) {
    console.error(
      '[Publish] Unexpected error:',
      error instanceof Error ? error.message : String(error)
    );
    return { success: false, error: 'Neočekivana greška' };
  }
}
