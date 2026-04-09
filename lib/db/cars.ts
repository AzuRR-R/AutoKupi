import { createClient } from '@/lib/supabase/server';
import type { Car, CarInsert, CarUpdate, CarWithImages, CarImage, CarImageInsert } from '@/types/car';

/**
 * Get all cars with their images
 */
export async function getAllCars(): Promise<CarWithImages[]> {
  const supabase = await createClient();
  
  const { data: cars, error } = await supabase
    .from('cars')
    .select(`
      *,
      car_images(*)
    `)
    .order('created_at', { ascending: false })
    .order('sort_order', { foreignTable: 'car_images', ascending: true });

  if (error) {
    console.error('Error fetching cars:', error);
    return [];
  }

  // Normalize the response to have 'images' property
  const normalized = cars?.map(car => ({
    ...car,
    images: car.car_images || []
  })) || [];

  return normalized as CarWithImages[];
}

/**
 * Get a single car by ID with images
 */
export async function getCarById(id: string): Promise<CarWithImages | null> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      car_images(*)
    `)
    .eq('id', id)
    .order('sort_order', { foreignTable: 'car_images', ascending: true })
    .single();

  if (error) {
    console.error('Error fetching car:', error);
    return null;
  }

  // Normalize the response to have 'images' property
  if (data) {
    return {
      ...data,
      images: data.car_images || []
    } as CarWithImages;
  }

  return null;
}

/**
 * Get a single car by slug (for public pages)
 */
export async function getCarBySlug(slug: string): Promise<CarWithImages | null> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      car_images(*)
    `)
    .eq('public_slug', slug)
    .order('sort_order', { foreignTable: 'car_images', ascending: true })
    .single();

  if (error) {
    console.error('Error fetching car by slug:', error);
    return null;
  }

  // Normalize the response to have 'images' property
  if (data) {
    return {
      ...data,
      images: data.car_images || []
    } as CarWithImages;
  }

  return null;
}

/**
 * Create a new car
 */
export async function createCar(carData: CarInsert): Promise<Car | null> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('cars')
    .insert(carData)
    .select()
    .single();

  if (error) {
    console.error('Error creating car:', error);
    return null;
  }

  return data;
}

/**
 * Update a car
 */
export async function updateCar(id: string, updates: CarUpdate): Promise<Car | null> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('cars')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating car:', error);
    return null;
  }

  return data;
}

/**
 * Delete a car
 */
export async function deleteCar(id: string): Promise<boolean> {
  const supabase = await createClient();
  
  const { error } = await supabase
    .from('cars')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting car:', error);
    return false;
  }

  return true;
}

/**
 * Add an image to a car
 */
export async function addCarImage(imageData: CarImageInsert): Promise<CarImage | null> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('car_images')
    .insert(imageData)
    .select()
    .single();

  if (error) {
    console.error('Error adding car image:', error);
    return null;
  }

  return data;
}

/**
 * Delete a car image
 */
export async function deleteCarImage(id: string): Promise<boolean> {
  const supabase = await createClient();
  
  const { error } = await supabase
    .from('car_images')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting car image:', error);
    return false;
  }

  return true;
}

/**
 * Get all images for a car
 */
export async function getCarImages(carId: string): Promise<CarImage[]> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('car_images')
    .select('*')
    .eq('car_id', carId)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Error fetching car images:', error);
    return [];
  }

  return data;
}

/**
 * Update car cover image
 */
export async function updateCarCoverImage(carId: string, imageUrl: string): Promise<boolean> {
  const supabase = await createClient();
  
  const { error } = await supabase
    .from('cars')
    .update({ cover_image_url: imageUrl })
    .eq('id', carId);

  if (error) {
    console.error('Error updating cover image:', error);
    return false;
  }

  return true;
}

/**
 * Search cars by make, model, or city
 */
export async function searchCars(query: string): Promise<CarWithImages[]> {
  const supabase = await createClient();
  
  const searchTerm = `%${query}%`;
  
  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      car_images(*)
    `)
    .or(`make.ilike.${searchTerm},model.ilike.${searchTerm},city.ilike.${searchTerm}`)
    .order('created_at', { ascending: false })
    .order('sort_order', { foreignTable: 'car_images', ascending: true });

  if (error) {
    console.error('Error searching cars:', error);
    return [];
  }

  // Normalize the response to have 'images' property
  const normalized = data?.map(car => ({
    ...car,
    images: car.car_images || []
  })) || [];

  return normalized as CarWithImages[];
}

/**
 * Filter cars by status
 */
export async function getCarsByStatus(status: string): Promise<CarWithImages[]> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      car_images(*)
    `)
    .eq('status', status)
    .order('created_at', { ascending: false })
    .order('sort_order', { foreignTable: 'car_images', ascending: true });

  if (error) {
    console.error('Error filtering cars by status:', error);
    return [];
  }

  // Normalize the response to have 'images' property
  const normalized = data?.map(car => ({
    ...car,
    images: car.car_images || []
  })) || [];

  return normalized as CarWithImages[];
}
