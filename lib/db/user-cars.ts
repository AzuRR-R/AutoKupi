import { createClient } from '@/lib/supabase/server';
import type { CarWithImages } from '@/types/car';

/**
 * Get all cars for a specific user
 */
export async function getUserCars(userId: string): Promise<CarWithImages[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      images:car_images(*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user cars:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
    return [];
  }

  return (data || []).map((car) => ({
    ...car,
    images: car.images || [],
  }));
}

/**
 * Check if a user owns a specific car
 */
export async function checkCarOwnership(carId: string, userId: string): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('cars')
    .select('id')
    .eq('id', carId)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return false;
  }

  return true;
}

/**
 * Get a single car by ID with ownership check
 */
export async function getUserCar(carId: string, userId: string): Promise<CarWithImages | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      images:car_images(*)
    `)
    .eq('id', carId)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    ...data,
    images: data.images || [],
  };
}

/**
 * Delete a car (with ownership check)
 */
export async function deleteUserCar(carId: string, userId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // First check ownership
  const isOwner = await checkCarOwnership(carId, userId);
  if (!isOwner) {
    return { success: false, error: 'You do not have permission to delete this car' };
  }

  // Delete car images first
  const { error: imagesError } = await supabase
    .from('car_images')
    .delete()
    .eq('car_id', carId);

  if (imagesError) {
    console.error('Error deleting car images:', {
      message: imagesError.message,
      code: imagesError.code,
      details: imagesError.details,
    });
    return { success: false, error: 'Failed to delete car images' };
  }

  // Delete the car
  const { error: carError } = await supabase
    .from('cars')
    .delete()
    .eq('id', carId)
    .eq('user_id', userId);

  if (carError) {
    console.error('Error deleting car:', {
      message: carError.message,
      code: carError.code,
      details: carError.details,
    });
    return { success: false, error: 'Failed to delete car' };
  }

  return { success: true };
}
