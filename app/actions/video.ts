'use server';

import { revalidatePath } from 'next/cache';
import { getCarById } from '@/lib/db/cars';
import { adminUpdateCar } from '@/lib/db/admin-cars';
import { generateCarVideo, cleanupTempFiles } from '@/lib/video/generate';
import { uploadCarVideo } from '@/lib/storage/videos';
import { addPublishLog } from '@/lib/db/publish-logs';

export type VideoGenerationResponse = {
  success: boolean;
  videoUrl?: string;
  error?: string;
};

/**
 * Generate video for a car listing
 */
export async function generateVideoAction(carId: string): Promise<VideoGenerationResponse> {
  try {
    // Fetch car with images
    const car = await getCarById(carId);

    if (!car) {
      return { success: false, error: 'Car not found' };
    }

    if (!car.images || car.images.length === 0) {
      await addPublishLog({
        car_id: carId,
        stage: 'video_generate',
        ok: false,
        message: 'No images available for video generation',
      });
      return { success: false, error: 'No images available. Please upload images first.' };
    }

    // Generate video
    console.log(`Generating video for car ${carId}...`);
    const videoResult = await generateCarVideo(car);

    if (!videoResult.success || !videoResult.videoPath) {
      await addPublishLog({
        car_id: carId,
        stage: 'video_generate',
        ok: false,
        message: videoResult.error || 'Video generation failed',
      });
      return { success: false, error: videoResult.error || 'Failed to generate video' };
    }

    // Upload video to Supabase
    console.log(`Uploading video for car ${carId}...`);
    const uploadResult = await uploadCarVideo(carId, videoResult.videoPath);

    // Cleanup temp files
    await cleanupTempFiles(carId);

    if (!uploadResult.success || !uploadResult.publicUrl) {
      await addPublishLog({
        car_id: carId,
        stage: 'video_generate',
        ok: false,
        message: uploadResult.error || 'Video upload failed',
      });
      return { success: false, error: uploadResult.error || 'Failed to upload video' };
    }

    // Update car with video URL and status (admin - bypasses RLS)
    await adminUpdateCar(carId, {
      video_url: uploadResult.publicUrl,
      status: 'ready',
    });

    // Log success
    await addPublishLog({
      car_id: carId,
      stage: 'video_generate',
      ok: true,
      message: 'Video generated and uploaded successfully',
      raw: { videoUrl: uploadResult.publicUrl },
    });

    // Revalidate the car detail page
    revalidatePath(`/admin/cars/${carId}`);

    return { success: true, videoUrl: uploadResult.publicUrl };
  } catch (error) {
    console.error('Video generation action error:', error);
    
    // Log error
    await addPublishLog({
      car_id: carId,
      stage: 'video_generate',
      ok: false,
      message: error instanceof Error ? error.message : 'Unknown error',
    });

    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred',
    };
  }
}
