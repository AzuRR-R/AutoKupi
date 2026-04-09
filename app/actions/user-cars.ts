'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { uploadCarImage } from '@/lib/storage/images';
import { checkCarOwnership } from '@/lib/db/user-cars';
import { addCarImage } from '@/lib/db/cars';
import { carFormSchema, generateSlug } from '@/lib/validations/car';
import type { CarFormData } from '@/types/car';

/**
 * Create a new car listing for the current user.
 * Saves all catalog FK IDs and detail fields (fuel, transmission, etc.)
 * introduced in migration 012.
 */
export async function createUserCar(formData: CarFormData) {
  try {
    const supabase = await createClient();

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: 'You must be logged in to create a listing' };
    }

    // Validate form data
    if (process.env.NODE_ENV !== 'production') {
      console.log('[createUserCar] contact_phone:', formData.contact_phone);
    }
    const validatedData = carFormSchema.parse(formData);

    const normalizedModel = validatedData.model ?? null;
    const normalizedModelId = validatedData.model_id ?? null;
    const normalizeOptionalText = (value?: string | null) =>
      value && value.trim() !== '' ? value : null;

    // Create car record with user_id
    const { data: car, error: carError } = await supabase
      .from('cars')
      .insert({
        // ── Core fields ──────────────────────────────────────────────────────
        title: validatedData.title,
        make: validatedData.make,
        model: validatedData.model,
        year: validatedData.year,
        mileage: validatedData.mileage ?? null,
        price: validatedData.price,
        currency: validatedData.currency || 'BAM',
        description: validatedData.description || null,
        contact_name: validatedData.contact_name,
        contact_phone: validatedData.contact_phone,
        city: validatedData.city,
        user_id: user.id,
        public_slug: '', // updated below after we have the id
        status: 'draft',
        cover_image_url: null,
        video_url: null,
        ig_media_id: null,
        fb_post_id: null,
        // ── Catalog FK IDs (migration 012) ───────────────────────────────────
        make_id: validatedData.make_id ?? null,
        model_id: normalizedModelId,
        variant_id: null,
        // ── Detail fields (migration 012) ────────────────────────────────────
        fuel: validatedData.fuel ?? null,
        transmission: validatedData.transmission ?? null,
        engine_cc: validatedData.engine_cc ?? null,
        power_kw: validatedData.power_kw ?? null,
        doors: validatedData.doors ?? null,

        // ── Extended vehicle specs (migration 018_vehicle_spec_fields) ─────
        drivetrain: normalizeOptionalText(validatedData.drivetrain),
        gear_count: normalizeOptionalText(validatedData.gear_count),
        door_count: normalizeOptionalText(validatedData.door_count),
        ownership: normalizeOptionalText(validatedData.ownership),
        seat_count: normalizeOptionalText(validatedData.seat_count),
        steering_side: normalizeOptionalText(validatedData.steering_side),
        damage_status: normalizeOptionalText(validatedData.damage_status),
        emission_standard: normalizeOptionalText(validatedData.emission_standard),
        climate_type: normalizeOptionalText(validatedData.climate_type),
        exterior_color: normalizeOptionalText(validatedData.exterior_color),
        body_type: normalizeOptionalText(validatedData.body_type),
        equipment: validatedData.equipment ?? [],
        safety: validatedData.safety ?? [],
      })
      .select()
      .single();

    if (carError || !car) {
      console.error('Error creating car:', carError);
      return { success: false, error: 'Failed to create car listing' };
    }

    // Generate and update slug
    const slug = generateSlug(car.make, car.model, car.id);
    const { error: slugError } = await supabase
      .from('cars')
      .update({ public_slug: slug })
      .eq('id', car.id);

    if (slugError) {
      console.error('Error updating slug:', slugError);
    }

    revalidatePath('/');
    revalidatePath('/my');

    return { success: true, carId: car.id };
  } catch (error) {
    console.error('Error in createUserCar:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

/**
 * Upload images for a user's car.
 */
export async function uploadUserCarImages(carId: string, formData: FormData) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: 'You must be logged in' };
    }

    const isOwner = await checkCarOwnership(carId, user.id);
    if (!isOwner) {
      return { success: false, error: 'You do not have permission to upload images for this listing' };
    }

    const files = formData.getAll('files') as File[];
    if (!files || files.length === 0) {
      return { success: false, error: 'No files provided' };
    }

    const uploadedImages = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const uploadResult = await uploadCarImage(file, carId, i);
      if (!uploadResult) continue;

      const image = await addCarImage({
        car_id: carId,
        storage_path: uploadResult.path,
        public_url: uploadResult.url,
        sort_order: i,
      });

      if (image) uploadedImages.push(image);
    }

    // Set first image as cover if no cover exists
    if (uploadedImages.length > 0) {
      const { data: car } = await supabase
        .from('cars')
        .select('cover_image_url')
        .eq('id', carId)
        .single();

      if (car && !car.cover_image_url) {
        await supabase
          .from('cars')
          .update({ cover_image_url: uploadedImages[0].public_url })
          .eq('id', carId);
      }
    }

    const { data: carData } = await supabase
      .from('cars')
      .select('public_slug')
      .eq('id', carId)
      .maybeSingle();

    revalidatePath('/my');
    if (carData?.public_slug) {
      revalidatePath(`/cars/${carData.public_slug}`);
    }

    return { success: true, images: uploadedImages };
  } catch (error) {
    console.error('Error in uploadUserCarImages:', error);
    return { success: false, error: 'Failed to upload images' };
  }
}

/**
 * Update a car listing (with ownership check).
 * Saves all catalog FK IDs and detail fields.
 */
export async function updateUserCar(carId: string, formData: CarFormData) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: 'You must be logged in' };
    }

    const isOwner = await checkCarOwnership(carId, user.id);
    if (!isOwner) {
      return { success: false, error: 'You do not have permission to edit this listing' };
    }

    const validatedData = carFormSchema.parse(formData);
    const normalizedModel = validatedData.model ?? null;
    const normalizedModelId = validatedData.model_id ?? null;
    const normalizeOptionalText = (value?: string | null) =>
      value && value.trim() !== '' ? value : null;
    const slug = generateSlug(validatedData.make, normalizedModel ?? 'na', carId);

    const { error: updateError } = await supabase
      .from('cars')
      .update({
        // ── Core fields ────────────────────────────────────────────────────
        title: validatedData.title,
        make: validatedData.make,
        model: validatedData.model,
        year: validatedData.year,
        mileage: validatedData.mileage ?? null,
        price: validatedData.price,
        currency: validatedData.currency || 'BAM',
        description: validatedData.description || null,
        contact_name: validatedData.contact_name,
        contact_phone: validatedData.contact_phone,
        city: validatedData.city,
        public_slug: slug,
        updated_at: new Date().toISOString(),
        // ── Catalog FK IDs (migration 012) ─────────────────────────────────
        make_id: validatedData.make_id ?? null,
        model_id: normalizedModelId,
        variant_id: null,
        // ── Detail fields (migration 012) ──────────────────────────────────
        fuel: validatedData.fuel ?? null,
        transmission: validatedData.transmission ?? null,
        engine_cc: validatedData.engine_cc ?? null,
        power_kw: validatedData.power_kw ?? null,
        doors: validatedData.doors ?? null,

        // ── Extended vehicle specs (migration 018_vehicle_spec_fields) ─────
        drivetrain: normalizeOptionalText(validatedData.drivetrain),
        gear_count: normalizeOptionalText(validatedData.gear_count),
        door_count: normalizeOptionalText(validatedData.door_count),
        ownership: normalizeOptionalText(validatedData.ownership),
        seat_count: normalizeOptionalText(validatedData.seat_count),
        steering_side: normalizeOptionalText(validatedData.steering_side),
        damage_status: normalizeOptionalText(validatedData.damage_status),
        emission_standard: normalizeOptionalText(validatedData.emission_standard),
        climate_type: normalizeOptionalText(validatedData.climate_type),
        exterior_color: normalizeOptionalText(validatedData.exterior_color),
        body_type: normalizeOptionalText(validatedData.body_type),
        equipment: validatedData.equipment ?? [],
        safety: validatedData.safety ?? [],
      })
      .eq('id', carId)
      .eq('user_id', user.id);

    if (updateError) {
      console.error('Error updating car:', updateError);
      return { success: false, error: 'Failed to update listing' };
    }

    revalidatePath('/');
    revalidatePath('/my');
    revalidatePath(`/cars/${slug}`);

    return { success: true };
  } catch (error) {
    console.error('Error in updateUserCar:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

/**
 * Delete a car listing (with ownership check).
 */
export async function deleteUserCarAction(carId: string) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: 'You must be logged in' };
    }

    const isOwner = await checkCarOwnership(carId, user.id);
    if (!isOwner) {
      return { success: false, error: 'You do not have permission to delete this listing' };
    }

    // Delete car images first
    await supabase.from('car_images').delete().eq('car_id', carId);

    const { error: deleteError } = await supabase
      .from('cars')
      .delete()
      .eq('id', carId)
      .eq('user_id', user.id);

    if (deleteError) {
      console.error('Error deleting car:', deleteError);
      return { success: false, error: 'Failed to delete listing' };
    }

    revalidatePath('/');
    revalidatePath('/my');

    return { success: true };
  } catch (error) {
    console.error('Error in deleteUserCarAction:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}
