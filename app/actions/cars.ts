'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminCreateCar, adminUpdateCar, adminDeleteCar, adminAddCarImage, adminDeleteCarImage, adminUpdateCarCoverImage } from '@/lib/db/admin-cars';
import { uploadCarImage, deleteCarImage as deleteStorageImage, deleteAllCarImages } from '@/lib/storage/images';
import { carFormSchema, generateSlug } from '@/lib/validations/car';
import { getUser } from '@/lib/auth/helpers';
import type { CarFormData, CarStatus } from '@/types/car';

/**
 * Create a new car listing
 */
export async function createCarAction(formData: CarFormData) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    // Validate form data
    const validated = carFormSchema.parse(formData);

    const modelForDb = validated.model ?? '';

    // Create car in database (admin - bypasses RLS)
    const car = await adminCreateCar({
      title: validated.title,
      make: validated.make,
      model: modelForDb,
      year: validated.year,
      mileage: validated.mileage || null,
      price: validated.price,
      currency: validated.currency,
      description: validated.description || null,
      contact_name: validated.contact_name,
      contact_phone: validated.contact_phone,
      city: validated.city,
      status: 'draft',
      public_slug: '', // Will be updated after we have the ID
      cover_image_url: null,
      video_url: null,
      ig_media_id: null,
      fb_post_id: null,
    });

    if (!car) {
      return { success: false, error: 'Failed to create car' };
    }

    // Generate and update slug
    const slug = generateSlug(car.make, car.model, car.id);
    await adminUpdateCar(car.id, { public_slug: slug });

    revalidatePath('/admin');
    return { success: true, carId: car.id };
  } catch (error) {
    console.error('Error in createCarAction:', error);
    return { success: false, error: 'Failed to create car' };
  }
}

/**
 * Update an existing car listing
 */
export async function updateCarAction(carId: string, formData: CarFormData) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    // Validate form data
    const validated = carFormSchema.parse(formData);

    const modelForDb = validated.model ?? '';

    // Generate new slug if make/model changed
    const slug = generateSlug(validated.make, modelForDb, carId);

    // Update car in database (admin - bypasses RLS)
    const car = await adminUpdateCar(carId, {
      title: validated.title,
      make: validated.make,
      model: modelForDb,
      year: validated.year,
      mileage: validated.mileage || null,
      price: validated.price,
      currency: validated.currency,
      description: validated.description || null,
      contact_name: validated.contact_name,
      contact_phone: validated.contact_phone,
      city: validated.city,
      public_slug: slug,
    });

    if (!car) {
      return { success: false, error: 'Failed to update car' };
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/cars/${carId}`);
    revalidatePath(`/cars/${slug}`);
    
    return { success: true };
  } catch (error) {
    console.error('Error in updateCarAction:', error);
    return { success: false, error: 'Failed to update car' };
  }
}

/**
 * Delete a car listing
 */
export async function deleteCarAction(carId: string) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    // Delete all images from storage
    await deleteAllCarImages(carId);

    // Delete car from database (admin - bypasses RLS, cascade will delete car_images records)
    const success = await adminDeleteCar(carId);

    if (!success) {
      return { success: false, error: 'Failed to delete car' };
    }

    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    console.error('Error in deleteCarAction:', error);
    return { success: false, error: 'Failed to delete car' };
  }
}

/**
 * Upload an image for a car
 */
export async function uploadCarImageAction(carId: string, formData: FormData) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    const file = formData.get('file') as File;
    const sortOrder = parseInt(formData.get('sortOrder') as string) || 0;

    if (!file) {
      return { success: false, error: 'No file provided' };
    }

    // Upload to storage
    const uploadResult = await uploadCarImage(file, carId, sortOrder);
    if (!uploadResult) {
      return { success: false, error: 'Failed to upload image' };
    }

    // Add to database (admin - bypasses RLS)
    const image = await adminAddCarImage({
      car_id: carId,
      storage_path: uploadResult.path,
      public_url: uploadResult.url,
      sort_order: sortOrder,
    });

    if (!image) {
      // Clean up uploaded file
      await deleteStorageImage(uploadResult.path);
      return { success: false, error: 'Failed to save image record' };
    }

    // If this is the first image, set it as cover
    if (sortOrder === 0) {
      await adminUpdateCarCoverImage(carId, uploadResult.url);
    }

    revalidatePath(`/admin/cars/${carId}`);
    return { success: true, image };
  } catch (error) {
    console.error('Error in uploadCarImageAction:', error);
    return { success: false, error: 'Failed to upload image' };
  }
}

/**
 * Delete a car image
 */
export async function deleteCarImageAction(imageId: string, storagePath: string, carId: string) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    // Delete from storage
    await deleteStorageImage(storagePath);

    // Delete from database (admin - bypasses RLS)
    const success = await adminDeleteCarImage(imageId);

    if (!success) {
      return { success: false, error: 'Failed to delete image' };
    }

    revalidatePath(`/admin/cars/${carId}`);
    return { success: true };
  } catch (error) {
    console.error('Error in deleteCarImageAction:', error);
    return { success: false, error: 'Failed to delete image' };
  }
}

/**
 * Update car status
 */
export async function updateCarStatusAction(carId: string, status: string) {
  try {
    // Check authentication
    const user = await getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    const car = await adminUpdateCar(carId, { status: status as CarStatus });

    if (!car) {
      return { success: false, error: 'Failed to update status' };
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/cars/${carId}`);
    
    return { success: true };
  } catch (error) {
    console.error('Error in updateCarStatusAction:', error);
    return { success: false, error: 'Failed to update status' };
  }
}
