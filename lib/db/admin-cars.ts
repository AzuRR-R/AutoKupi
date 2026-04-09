import { createServiceClient } from '@/lib/supabase/server';
import type { Car, CarInsert, CarUpdate, CarWithImages, CarImage, CarImageInsert } from '@/types/car';

/**
 * Admin-specific car operations using service role (bypasses RLS)
 * These functions should only be called from admin actions after auth check
 */

/**
 * Create a new car (admin)
 */
export async function adminCreateCar(carData: CarInsert): Promise<Car | null> {
  const supabase = createServiceClient();
  
  const { data, error } = await supabase
    .from('cars')
    .insert(carData)
    .select()
    .single();

  if (error) {
    console.error('Error creating car (admin):', error);
    return null;
  }

  return data;
}

/**
 * Update a car (admin)
 */
export async function adminUpdateCar(id: string, updates: CarUpdate): Promise<Car | null> {
  const supabase = createServiceClient();
  
  const { data, error } = await supabase
    .from('cars')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating car (admin):', error);
    return null;
  }

  return data;
}

/**
 * Delete a car (admin)
 */
export async function adminDeleteCar(id: string): Promise<boolean> {
  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from('cars')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting car (admin):', error);
    return false;
  }

  return true;
}

/**
 * Add an image to a car (admin)
 */
export async function adminAddCarImage(imageData: CarImageInsert): Promise<CarImage | null> {
  const supabase = createServiceClient();
  
  const { data, error } = await supabase
    .from('car_images')
    .insert(imageData)
    .select()
    .single();

  if (error) {
    console.error('Error adding car image (admin):', error);
    return null;
  }

  return data;
}

/**
 * Delete a car image (admin)
 */
export async function adminDeleteCarImage(id: string): Promise<boolean> {
  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from('car_images')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting car image (admin):', error);
    return false;
  }

  return true;
}

/**
 * Update car cover image (admin)
 */
export async function adminUpdateCarCoverImage(carId: string, imageUrl: string): Promise<boolean> {
  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from('cars')
    .update({ cover_image_url: imageUrl })
    .eq('id', carId);

  if (error) {
    console.error('Error updating cover image (admin):', error);
    return false;
  }

  return true;
}
