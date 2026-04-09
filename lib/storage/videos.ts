import { createClient } from '@/lib/supabase/server';
import { promises as fs } from 'fs';

/**
 * Upload video file to Supabase Storage
 * Always uploads to ${carId}/output.mp4 (overwrites existing)
 */
export async function uploadCarVideo(
  carId: string,
  videoPath: string
): Promise<{ success: boolean; publicUrl?: string; error?: string }> {
  try {
    const supabase = await createClient();

    // Read video file
    const videoBuffer = await fs.readFile(videoPath);
    
    // Always use the same path: ${carId}/output.mp4
    const fileName = `${carId}/output.mp4`;

    // Upload to Supabase Storage with upsert (overwrites existing)
    const { data, error } = await supabase.storage
      .from('car-videos')
      .upload(fileName, videoBuffer, {
        contentType: 'video/mp4',
        upsert: true, // Overwrite existing file
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return { success: false, error: error.message };
    }

    console.log('Uploaded car video to:', fileName);

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('car-videos')
      .getPublicUrl(fileName);

    return { success: true, publicUrl };
  } catch (error) {
    console.error('Video upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete video from Supabase Storage
 */
export async function deleteCarVideo(videoUrl: string): Promise<boolean> {
  try {
    const supabase = await createClient();

    // Extract path from URL
    const url = new URL(videoUrl);
    const pathParts = url.pathname.split('/car-videos/');
    if (pathParts.length < 2) {
      console.error('Invalid video URL format');
      return false;
    }

    const filePath = pathParts[1];

    const { error } = await supabase.storage
      .from('car-videos')
      .remove([filePath]);

    if (error) {
      console.error('Error deleting video:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Video deletion error:', error);
    return false;
  }
}
