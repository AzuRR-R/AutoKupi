import { createClient } from '@/lib/supabase/server';

const BUCKET_NAME = 'car-images';

/**
 * Upload an image to Supabase Storage
 */
export async function uploadCarImage(
  file: File,
  carId: string,
  sortOrder: number
): Promise<{ path: string; url: string } | null> {
  try {
    const supabase = await createClient();
    
    // Generate unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${carId}/${Date.now()}-${sortOrder}.${fileExt}`;
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Error uploading image:', error);
      return null;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    return {
      path: data.path,
      url: publicUrl,
    };
  } catch (error) {
    console.error('Error in uploadCarImage:', error);
    return null;
  }
}

/**
 * Delete an image from Supabase Storage
 */
export async function deleteCarImage(path: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path]);

    if (error) {
      console.error('Error deleting image:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in deleteCarImage:', error);
    return false;
  }
}

/**
 * Delete all images for a car
 */
export async function deleteAllCarImages(carId: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    
    // List all files in the car's folder
    const { data: files, error: listError } = await supabase.storage
      .from(BUCKET_NAME)
      .list(carId);

    if (listError || !files || files.length === 0) {
      return true; // No files to delete
    }

    // Delete all files
    const filePaths = files.map(file => `${carId}/${file.name}`);
    const { error: deleteError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove(filePaths);

    if (deleteError) {
      console.error('Error deleting car images:', deleteError);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in deleteAllCarImages:', error);
    return false;
  }
}

/**
 * Validate image file
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Check file type
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.' };
  }

  // Check file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return { valid: false, error: 'File too large. Maximum size is 5MB.' };
  }

  return { valid: true };
}
