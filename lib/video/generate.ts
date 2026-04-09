import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { CarWithImages } from '@/types/car';

export type VideoGenerationResult = {
  success: boolean;
  videoPath?: string;
  error?: string;
};

/**
 * Generate a vertical video (1080x1920) from car images with text overlays
 */
export async function generateCarVideo(car: CarWithImages): Promise<VideoGenerationResult> {
  const tempDir = path.join(process.cwd(), 'tmp', 'video-gen', car.id);
  
  try {
    // Ensure temp directory exists
    await fs.mkdir(tempDir, { recursive: true });

    // Download images to temp directory
    const imagePaths = await downloadImages(car.images, tempDir);
    
    if (imagePaths.length === 0) {
      return { success: false, error: 'No images to process' };
    }

    // Generate video
    const outputPath = path.join(tempDir, 'output.mp4');
    const ffmpegResult = await runFFmpeg(car, imagePaths, outputPath);

    if (!ffmpegResult.success) {
      return { success: false, error: ffmpegResult.error };
    }

    return { success: true, videoPath: outputPath };
  } catch (error) {
    console.error('Video generation error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Download images from URLs to local temp directory
 */
type VideoImage = { public_url: string };

async function downloadImages(images: VideoImage[], tempDir: string): Promise<string[]> {
  const imagePaths: string[] = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    const imagePath = path.join(tempDir, `image_${i}.jpg`);

    try {
      const response = await fetch(image.public_url);
      if (!response.ok) {
        console.error(`Failed to download image ${i}:`, response.statusText);
        continue;
      }

      const buffer = await response.arrayBuffer();
      await fs.writeFile(imagePath, Buffer.from(buffer));
      imagePaths.push(imagePath);
    } catch (error) {
      console.error(`Error downloading image ${i}:`, error);
    }
  }

  return imagePaths;
}

/**
 * Run FFmpeg to create video with overlays
 */
async function runFFmpeg(
  car: CarWithImages,
  imagePaths: string[],
  outputPath: string
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    const duration = imagePaths.length === 1 ? 8 : 2.5;

    // Use env-configurable FFmpeg binary path
    const ffmpegBin = process.env.FFMPEG_PATH || 'ffmpeg';

    // Build FFmpeg command
    const args = buildFFmpegArgs(car, imagePaths, outputPath, duration);

    console.log(`Running FFmpeg (${ffmpegBin}) with args:`, args.join(' '));

    const ffmpeg = spawn(ffmpegBin, args);

    let stderr = '';

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true });
      } else {
        // Log full stderr to server console for debugging
        console.error('FFmpeg stderr:', stderr);
        
        // Extract a short reason from stderr (last few lines usually contain the error)
        const stderrLines = stderr.trim().split('\n');
        const lastLines = stderrLines.slice(-3).join(' ');
        const shortReason = lastLines.substring(0, 200) || 'Unknown error';
        
        resolve({ 
          success: false, 
          error: `FFmpeg failed: ${shortReason}` 
        });
      }
    });

    ffmpeg.on('error', (error) => {
      console.error('FFmpeg spawn error:', error);
      resolve({ 
        success: false, 
        error: `Failed to start FFmpeg: ${error.message}` 
      });
    });
  });
}

/**
 * Build FFmpeg arguments for video generation
 */
function buildFFmpegArgs(
  car: CarWithImages,
  imagePaths: string[],
  outputPath: string,
  duration: number
): string[] {
  const args: string[] = ['-y']; // Overwrite output file

  // Input images with duration
  imagePaths.forEach((imagePath) => {
    args.push('-loop', '1', '-t', duration.toString(), '-i', imagePath);
  });

  // Complex filter for slideshow with fade transitions and text overlays
  const filterComplex = buildFilterComplex(car, imagePaths.length, duration);
  args.push('-filter_complex', filterComplex);

  // Output settings
  args.push(
    '-map', '[outv]',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '23',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath
  );

  return args;
}

/**
 * Build FFmpeg filter complex for video effects and overlays
 */
function buildFilterComplex(car: CarWithImages, imageCount: number, duration: number): string {
  const filters: string[] = [];
  const fadeDuration = 0.5;

  // Scale and crop each image to 1080x1920 (center crop)
  for (let i = 0; i < imageCount; i++) {
    filters.push(
      `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[v${i}]`
    );
  }

  // Create fade transitions between images
  if (imageCount === 1) {
    // Single image - just use it
    filters.push(`[v0]format=yuv420p[base]`);
  } else {
    // Multiple images - create slideshow with fades
    let current = 'v0';
    for (let i = 1; i < imageCount; i++) {
      const offset = i * duration - fadeDuration;
      filters.push(
        `[${current}][v${i}]xfade=transition=fade:duration=${fadeDuration}:offset=${offset}[f${i}]`
      );
      current = `f${i}`;
    }
    filters.push(`[${current}]format=yuv420p[base]`);
  }

  // Add text overlays
  const textOverlays = buildTextOverlays(car);
  filters.push(`[base]${textOverlays}[outv]`);

  return filters.join(';');
}

/**
 * Build text overlay filters
 */
function buildTextOverlays(car: CarWithImages): string {
  const overlays: string[] = [];

  // Title: MAKE MODEL YEAR (top)
  const title = `${car.make} ${car.model} ${car.year}`.toUpperCase();
  overlays.push(
    `drawtext=text='${escapeText(title)}':fontsize=60:fontcolor=white:` +
    `x=(w-text_w)/2:y=100:box=1:boxcolor=black@0.7:boxborderw=20`
  );

  // Price (middle)
  const price = `${car.price.toLocaleString()} ${car.currency}`;
  overlays.push(
    `drawtext=text='${escapeText(price)}':fontsize=80:fontcolor=white:` +
    `x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.7:boxborderw=20`
  );

  // City (below price)
  overlays.push(
    `drawtext=text='${escapeText(car.city)}':fontsize=50:fontcolor=white:` +
    `x=(w-text_w)/2:y=(h-text_h)/2+120:box=1:boxcolor=black@0.7:boxborderw=15`
  );

  // Contact phone (bottom)
  overlays.push(
    `drawtext=text='${escapeText(car.contact_phone)}':fontsize=45:fontcolor=white:` +
    `x=(w-text_w)/2:y=h-150:box=1:boxcolor=black@0.7:boxborderw=15`
  );

  // Watermark: AutoPost (bottom-right)
  overlays.push(
    `drawtext=text='AutoPost':fontsize=30:fontcolor=white@0.8:` +
    `x=w-text_w-30:y=h-text_h-30`
  );

  return overlays.join(',');
}

/**
 * Escape text for FFmpeg drawtext filter
 */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

/**
 * Cleanup temporary files
 */
export async function cleanupTempFiles(carId: string): Promise<void> {
  const tempDir = path.join(process.cwd(), 'tmp', 'video-gen', carId);
  
  try {
    await fs.rm(tempDir, { recursive: true, force: true });
  } catch (error) {
    console.error('Error cleaning up temp files:', error);
  }
}
