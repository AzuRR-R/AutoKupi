/**
 * IG-safe image generation — server-only.
 *
 * Instagram feed images must have an aspect ratio between 4:5 (0.8) and
 * 1.91:1. Raw user-uploaded car images can be any size, so we normalize
 * them to 1080×1350 (4:5 portrait) using FFmpeg before sending to the
 * Graph API.
 *
 * Storage path: car-images/{carId}/ig_cover.jpg  (public bucket, upsert)
 * Idempotent: if the file already exists it is returned without regenerating.
 */
import 'server-only';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import { createServiceClient } from '@/lib/supabase/server';

// ── Constants ─────────────────────────────────────────────────────────────────

/** 4:5 portrait — recommended IG feed ratio, within the 0.8–1.91 allowed range */
const IG_WIDTH = 1080;
const IG_HEIGHT = 1350;

/** Reuse the existing public image bucket */
const IG_BUCKET = 'car-images';

/** Predictable storage path for the IG-safe variant */
const igStoragePath = (carId: string) => `${carId}/ig_cover.jpg`;

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Ensure an IG-safe (1080×1350 JPG) variant of the car's cover image exists
 * in Supabase Storage.
 *
 * - Idempotent: if `{carId}/ig_cover.jpg` already exists, returns its URL.
 * - Uses FFmpeg scale+center-crop (same binary used for video generation).
 * - Cleans up temp files on success or failure.
 *
 * @param carId     UUID of the car
 * @param sourceUrl Public HTTPS URL of the original cover image
 * @returns         Public HTTPS URL of the IG-safe image, or null on failure
 */
export async function ensureIgSafeImage(
  carId: string,
  sourceUrl: string,
): Promise<string | null> {
  const storagePath = igStoragePath(carId);
  const db = createServiceClient();

  // ── 1. Idempotency check ─────────────────────────────────────────────────
  // List files in the car's directory and look for ig_cover.jpg
  const { data: existingFiles } = await db.storage
    .from(IG_BUCKET)
    .list(carId, { limit: 100 });

  if (existingFiles?.some((f) => f.name === 'ig_cover.jpg')) {
    const { data: { publicUrl } } = db.storage
      .from(IG_BUCKET)
      .getPublicUrl(storagePath);
    console.log(`[IgImage] Reusing existing IG-safe image for car ${carId}`);
    return publicUrl;
  }

  // ── 2. Temp directory ────────────────────────────────────────────────────
  const tempDir = path.join(process.cwd(), 'tmp', 'ig-image', carId);
  await fs.mkdir(tempDir, { recursive: true });

  // Use a generic extension-less name for input so FFmpeg auto-detects format
  const inputPath = path.join(tempDir, 'source_input');
  const outputPath = path.join(tempDir, 'ig_cover.jpg');

  try {
    // ── 3. Download source image ───────────────────────────────────────────
    const res = await fetch(sourceUrl);
    if (!res.ok) {
      throw new Error(
        `[IgImage] Failed to download source image: HTTP ${res.status} ${res.statusText}`,
      );
    }
    const buffer = await res.arrayBuffer();
    await fs.writeFile(inputPath, Buffer.from(buffer));

    // ── 4. FFmpeg: scale + center-crop to IG_WIDTH × IG_HEIGHT ────────────
    const ffmpegBin = process.env.FFMPEG_PATH ?? 'ffmpeg';
    const ok = await runFfmpegCrop(ffmpegBin, inputPath, outputPath);
    if (!ok) {
      throw new Error('[IgImage] FFmpeg crop step failed — see server logs for details');
    }

    // ── 5. Upload to Supabase Storage ─────────────────────────────────────
    const fileBuffer = await fs.readFile(outputPath);
    const { error: uploadError } = await db.storage
      .from(IG_BUCKET)
      .upload(storagePath, fileBuffer, {
        contentType: 'image/jpeg',
        upsert: true, // overwrite if a previous partial upload exists
      });

    if (uploadError) {
      throw new Error(`[IgImage] Storage upload failed: ${uploadError.message}`);
    }

    const {
      data: { publicUrl },
    } = db.storage.from(IG_BUCKET).getPublicUrl(storagePath);

    console.log(`[IgImage] Generated IG-safe image for car ${carId}: ${publicUrl}`);
    return publicUrl;
  } catch (err) {
    console.error(
      `[IgImage] Failed to generate IG-safe image for car ${carId}:`,
      err instanceof Error ? err.message : String(err),
    );
    return null;
  } finally {
    // ── 6. Cleanup temp files ──────────────────────────────────────────────
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * Run FFmpeg to scale + center-crop an image to IG_WIDTH × IG_HEIGHT.
 *
 * Filter chain (same pattern as lib/video/generate.ts):
 *   scale=1080:1350:force_original_aspect_ratio=increase
 *     → upscale so the shorter dimension reaches the target
 *   crop=1080:1350
 *     → center-crop to exact target dimensions
 *
 * Output: JPEG at ~85% quality (-q:v 2), single frame.
 */
function runFfmpegCrop(
  ffmpegBin: string,
  inputPath: string,
  outputPath: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    const args = [
      '-y',                    // overwrite output without asking
      '-i', inputPath,
      '-vf',
      [
        `scale=${IG_WIDTH}:${IG_HEIGHT}:force_original_aspect_ratio=increase`,
        `crop=${IG_WIDTH}:${IG_HEIGHT}`,
      ].join(','),
      '-q:v', '2',             // JPEG quality ~85%
      '-frames:v', '1',        // single output frame (image, not video)
      outputPath,
    ];

    const proc = spawn(ffmpegBin, args);
    let stderr = '';

    proc.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        // Log last 500 chars of stderr (contains the actual error)
        console.error('[IgImage] FFmpeg exited with code', code);
        console.error('[IgImage] FFmpeg stderr (tail):', stderr.slice(-500));
        resolve(false);
      } else {
        resolve(true);
      }
    });

    proc.on('error', (err) => {
      console.error('[IgImage] FFmpeg spawn error:', err.message);
      resolve(false);
    });
  });
}
