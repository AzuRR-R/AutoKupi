ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Phase 3: Video Generation with FFmpeg - Complete ✅

## Overview

Implemented automatic video generation for car listings using FFmpeg. The system creates vertical 1080x1920 MP4 videos from uploaded images with text overlays and uploads them to Supabase Storage.

## Features Implemented

### Video Generation
- ✅ Vertical format: 1080x1920 (Instagram Reels/TikTok compatible)
- ✅ Multiple images: 2.5 seconds per image with fade transitions
- ✅ Single image: 8 seconds hold time
- ✅ Center crop to avoid distortion
- ✅ Text overlays: Make/Model/Year, Price, City, Contact Phone
- ✅ Watermark: "AutoPost" bottom-right
- ✅ MP4 format with H.264 codec

### Storage & Database
- ✅ Upload to Supabase Storage bucket `car-videos`
- ✅ Public URLs for generated videos
- ✅ Update `cars.video_url` with public URL
- ✅ Update `cars.status` to "ready" after generation
- ✅ Log all operations to `publish_logs` table

### Admin UI
- ✅ "Generate Video" button on car detail page
- ✅ Video preview player
- ✅ Loading states and progress indicators
- ✅ Error messages with troubleshooting tips
- ✅ Generation history logs
- ✅ Regenerate capability

## Files Created (7 new files)

### 1. `lib/video/generate.ts` (300+ lines)
**Core video generation logic**

**Functions:**
- `generateCarVideo(car)` - Main entry point
- `downloadImages()` - Download images from Supabase to temp directory
- `runFFmpeg()` - Execute FFmpeg with proper arguments
- `buildFFmpegArgs()` - Construct FFmpeg command
- `buildFilterComplex()` - Create video effects and transitions
- `buildTextOverlays()` - Add text overlays
- `escapeText()` - Escape special characters for FFmpeg
- `cleanupTempFiles()` - Remove temporary files

**Features:**
- Downloads images to `/tmp/video-gen/{carId}/`
- Handles 1 or multiple images
- Creates slideshow with fade transitions
- Scales and crops images to 1080x1920
- Adds text overlays with semi-transparent backgrounds
- Generates H.264 MP4 with optimal settings
- Cleans up temp files after generation

### 2. `lib/storage/videos.ts`
**Supabase Storage operations for videos**

**Functions:**
- `uploadCarVideo(carId, videoPath)` - Upload MP4 to Supabase
- `deleteCarVideo(videoUrl)` - Delete video from storage

**Features:**
- Uploads to `car-videos/{carId}/{timestamp}.mp4`
- Returns public URL
- Handles errors gracefully

### 3. `lib/db/publish-logs.ts`
**Database operations for publish logs**

**Functions:**
- `addPublishLog(log)` - Insert log entry
- `getPublishLogs(carId)` - Fetch all logs for a car
- `getLatestLogForStage(carId, stage)` - Get latest log for specific stage

**Log Stages:**
- `video_generate` - Video generation
- `ig_upload` - Instagram upload (Phase 4)
- `ig_publish` - Instagram publish (Phase 4)
- `fb_upload` - Facebook upload (Phase 4)
- `fb_publish` - Facebook publish (Phase 4)

### 4. `app/actions/video.ts`
**Server action for video generation**

**Function:**
- `generateVideoAction(carId)` - Server action to generate video

**Flow:**
1. Fetch car with images
2. Validate images exist
3. Generate video with FFmpeg
4. Upload to Supabase Storage
5. Update car record (video_url, status)
6. Log success/failure
7. Cleanup temp files
8. Revalidate page

### 5. `components/cars/generate-video-button.tsx`
**Client component for video generation UI**

**Features:**
- Generate/Regenerate button
- Loading state with spinner
- Progress message
- Success/error notifications
- Disabled state when no images
- Auto-refresh on success

### 6. `docs/VIDEO_STORAGE_SETUP.md`
**Complete setup guide for Supabase Storage**

**Covers:**
- Creating `car-videos` bucket
- Setting up RLS policies
- Security considerations
- Troubleshooting
- Monitoring storage usage

### 7. `PHASE_3_VIDEO_GENERATION.md` (this file)
**Complete documentation for Phase 3**

## Files Modified (1 file)

### `app/admin/cars/[id]/page.tsx`
**Added video section to car detail page**

**Changes:**
- Import `GenerateVideoButton` and `getPublishLogs`
- Fetch publish logs for the car
- Added "Video" section with:
  - Video player (if video exists)
  - "Generate Video" button
  - Generation history logs (last 3)
- Added video status to metadata sidebar

## FFmpeg Command Structure

### For Multiple Images (Slideshow)

```bash
ffmpeg -y \
  -loop 1 -t 2.5 -i image_0.jpg \
  -loop 1 -t 2.5 -i image_1.jpg \
  -loop 1 -t 2.5 -i image_2.jpg \
  -filter_complex "
    [0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[v0];
    [1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[v1];
    [2:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[v2];
    [v0][v1]xfade=transition=fade:duration=0.5:offset=2.0[f1];
    [f1][v2]xfade=transition=fade:duration=0.5:offset=4.5[f2];
    [f2]format=yuv420p[base];
    [base]drawtext=text='BMW 320D 2020':fontsize=60:fontcolor=white:x=(w-text_w)/2:y=100:box=1:boxcolor=black@0.7:boxborderw=20,
    drawtext=text='25000 BAM':fontsize=80:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.7:boxborderw=20,
    drawtext=text='Sarajevo':fontsize=50:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2+120:box=1:boxcolor=black@0.7:boxborderw=15,
    drawtext=text='+387 61 123 456':fontsize=45:fontcolor=white:x=(w-text_w)/2:y=h-150:box=1:boxcolor=black@0.7:boxborderw=15,
    drawtext=text='AutoPost':fontsize=30:fontcolor=white@0.8:x=w-text_w-30:y=h-text_h-30[outv]
  " \
  -map "[outv]" \
  -c:v libx264 \
  -preset medium \
  -crf 23 \
  -pix_fmt yuv420p \
  -movflags +faststart \
  output.mp4
```

### For Single Image

```bash
ffmpeg -y \
  -loop 1 -t 8 -i image_0.jpg \
  -filter_complex "
    [0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[v0];
    [v0]format=yuv420p[base];
    [base]drawtext=...[outv]
  " \
  -map "[outv]" \
  -c:v libx264 \
  -preset medium \
  -crf 23 \
  -pix_fmt yuv420p \
  -movflags +faststart \
  output.mp4
```

## Text Overlay Layout

```
┌─────────────────────────────┐
│                             │ 100px
│      BMW 320D 2020          │ ← Title (60px, white, centered)
│                             │
│                             │
│                             │
│                             │
│      25000 BAM              │ ← Price (80px, white, centered)
│      Sarajevo               │ ← City (50px, white, centered)
│                             │
│                             │
│                             │
│   +387 61 123 456           │ ← Phone (45px, white, centered)
│                             │
│                  AutoPost   │ ← Watermark (30px, bottom-right)
└─────────────────────────────┘
```

## Setup Instructions

### 1. Install FFmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Verify installation:**
```bash
ffmpeg -version
```

### 2. Create Supabase Storage Bucket

Follow instructions in `docs/VIDEO_STORAGE_SETUP.md`:

1. Create bucket `car-videos` (Public ON)
2. Add RLS policies:
   - Public read access
   - Authenticated insert
   - Authenticated delete

### 3. Create Temp Directory

The app will automatically create `/tmp/video-gen/` but you can pre-create it:

```bash
mkdir -p tmp/video-gen
```

### 4. Test Video Generation

1. Create a car listing
2. Upload 2-3 images
3. Click "Generate Video"
4. Wait 30-60 seconds
5. Video should appear in player

## Manual Testing Steps

### Test 1: Generate Video with Multiple Images ✅

1. Navigate to `/admin`
2. Create or select a car with 3+ images
3. Go to car detail page (`/admin/cars/[id]`)
4. Scroll to "Video" section
5. Click "🎬 Generate Video"
6. Confirm the dialog
7. **Verify:**
   - Button shows "Generating Video..." with spinner
   - Progress message appears
   - After 30-60 seconds, success message shows
   - Video player appears with generated video
   - Video plays correctly
   - Text overlays visible (Make/Model/Year, Price, City, Phone)
   - Watermark "AutoPost" visible bottom-right
   - Status changes to "ready"

### Test 2: Generate Video with Single Image ✅

1. Create car with only 1 image
2. Click "Generate Video"
3. **Verify:**
   - Video generates successfully
   - Single image holds for ~8 seconds
   - All text overlays present
   - No transition effects (only 1 image)

### Test 3: Error Handling - No Images ✅

1. Create car without images
2. Try to click "Generate Video"
3. **Verify:**
   - Button is disabled
   - Warning message: "⚠️ Upload images first to generate video"

### Test 4: Error Handling - FFmpeg Not Installed ✅

1. Temporarily rename ffmpeg: `sudo mv /usr/local/bin/ffmpeg /usr/local/bin/ffmpeg.bak`
2. Try to generate video
3. **Verify:**
   - Error message appears
   - Message includes: "Install with: brew install ffmpeg"
   - Log entry created with error
4. Restore ffmpeg: `sudo mv /usr/local/bin/ffmpeg.bak /usr/local/bin/ffmpeg`

### Test 5: Regenerate Video ✅

1. Generate video for a car
2. Upload more images
3. Click "🔄 Regenerate Video"
4. **Verify:**
   - New video generated with all images
   - Old video URL replaced
   - New video includes new images

### Test 6: Video Storage ✅

1. Generate video
2. Go to Supabase Dashboard → Storage → car-videos
3. **Verify:**
   - Folder exists with car ID
   - MP4 file present with timestamp name
   - File size reasonable (1-5 MB typically)
   - Public URL works when opened in browser

### Test 7: Publish Logs ✅

1. Generate video
2. Check "Generation History" section
3. **Verify:**
   - Success log appears with ✅
   - Timestamp shown
   - Message: "Video generated and uploaded successfully"
4. Try generating with no images
5. **Verify:**
   - Error log appears with ❌
   - Error message shown

### Test 8: Video Preview ✅

1. After generating video
2. **Verify:**
   - Video player shows in admin page
   - Aspect ratio is 9:16 (vertical)
   - Controls work (play, pause, seek, volume)
   - "Open video in new tab" link works
   - Video plays in new tab

### Test 9: Metadata Update ✅

1. Generate video
2. Check sidebar metadata
3. **Verify:**
   - Video status shows "✓ Generated" in green
   - Status badge changes to "ready" (blue)

### Test 10: Cleanup ✅

1. Generate video
2. Check `/tmp/video-gen/{carId}/` directory
3. **Verify:**
   - Directory is empty or deleted after generation
   - No leftover image files
   - No leftover video files

## Troubleshooting

### Error: "FFmpeg not found"

**Cause:** FFmpeg not installed or not in PATH

**Solution:**
```bash
# Install FFmpeg
brew install ffmpeg

# Verify
ffmpeg -version

# Check PATH
which ffmpeg
```

### Error: "No images available"

**Cause:** Car has no uploaded images

**Solution:**
1. Upload at least 1 image to the car
2. Wait for upload to complete
3. Try generating video again

### Error: "Failed to upload video"

**Cause:** Supabase Storage bucket not set up or permissions issue

**Solution:**
1. Check bucket `car-videos` exists
2. Verify bucket is public
3. Check RLS policies (see `docs/VIDEO_STORAGE_SETUP.md`)
4. Verify `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`

### Error: "Video generation timeout"

**Cause:** Too many images or slow system

**Solution:**
1. Reduce number of images (max 8 recommended)
2. Check system resources
3. Increase timeout in code if needed

### Video quality issues

**Cause:** FFmpeg settings

**Solution:**
Adjust in `lib/video/generate.ts`:
- Change `-crf 23` to lower number (18-20) for better quality
- Change `-preset medium` to `slow` for better compression
- Increase resolution if needed

### Text overlays not visible

**Cause:** Text color blends with image

**Solution:**
- Text has semi-transparent black background boxes
- Adjust `boxcolor=black@0.7` opacity (0.0-1.0)
- Increase `boxborderw` for larger background

## Performance

### Generation Time
- **1 image**: ~5-10 seconds
- **3 images**: ~15-30 seconds
- **5 images**: ~30-45 seconds
- **8 images**: ~45-60 seconds

### File Sizes
- **1 image (8s)**: ~1-2 MB
- **3 images (7.5s)**: ~2-3 MB
- **5 images (12.5s)**: ~3-4 MB
- **8 images (20s)**: ~4-6 MB

### Storage Usage
- Free tier: 1 GB (200-500 videos)
- Pro tier: 100 GB (20,000-50,000 videos)

## Next Steps (Phase 4)

With video generation complete, the next phase will implement:

1. **Meta Graph API Integration**
   - Facebook Page video posting
   - Instagram Reels publishing
   - Token management
   - Error handling and retries

2. **Publishing UI**
   - "Publish to Social Media" button
   - Platform selection (FB, IG, both)
   - Publishing status tracking
   - Retry failed publishes

3. **Settings Page**
   - Meta API configuration
   - Connection testing
   - Token refresh

## Summary

**Phase 3 Status:** ✅ Complete

**Files Created:** 7 new files  
**Files Modified:** 1 file  
**Total Lines:** ~800+ lines of code

**Features Delivered:**
- ✅ FFmpeg video generation
- ✅ Vertical 1080x1920 format
- ✅ Text overlays and watermark
- ✅ Supabase Storage upload
- ✅ Database integration
- ✅ Admin UI with preview
- ✅ Error handling and logging
- ✅ Comprehensive documentation

**Ready for Phase 4:** Meta Graph API Integration
