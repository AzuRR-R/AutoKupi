ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Phase 3: Video Generation - Quick Start Guide

## Prerequisites Checklist

- [ ] Node.js installed
- [ ] FFmpeg installed (`brew install ffmpeg`)
- [ ] Supabase project set up
- [ ] Storage bucket `car-videos` created
- [ ] RLS policies configured

## 1. Install FFmpeg

```bash
# macOS
brew install ffmpeg

# Verify
ffmpeg -version
```

## 2. Create Supabase Storage Bucket

### Via Dashboard:
1. Go to Supabase Dashboard → Storage
2. Click "New bucket"
3. Name: `car-videos`
4. Public bucket: **ON**
5. Click "Create bucket"

### Add Policies:

**Policy 1: Public Read**
```sql
CREATE POLICY "Public read access for car videos"
ON storage.objects FOR SELECT
USING (bucket_id = 'car-videos');
```

**Policy 2: Authenticated Insert**
```sql
CREATE POLICY "Authenticated users can upload videos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);
```

**Policy 3: Authenticated Delete**
```sql
CREATE POLICY "Authenticated users can delete videos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);
```

## 3. Test Video Generation

### Step-by-Step Test:

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Login to admin:**
   - Go to `http://localhost:3000/login`
   - Login with admin credentials

3. **Create/Select a car:**
   - Go to `/admin`
   - Create new car or select existing one

4. **Upload images:**
   - Upload 2-3 images
   - Wait for uploads to complete

5. **Generate video:**
   - Scroll to "Video" section
   - Click "🎬 Generate Video"
   - Confirm dialog
   - Wait 30-60 seconds

6. **Verify:**
   - ✅ Video player appears
   - ✅ Video plays correctly
   - ✅ Text overlays visible
   - ✅ Watermark "AutoPost" visible
   - ✅ Status changes to "ready"

## 4. Verify in Supabase

1. Go to Supabase Dashboard → Storage → car-videos
2. Check folder with car ID exists
3. Check MP4 file is present
4. Click file → Copy URL
5. Open URL in browser → Video should play

## Troubleshooting

### "FFmpeg not found"
```bash
# Install
brew install ffmpeg

# Verify
which ffmpeg
ffmpeg -version
```

### "No images available"
- Upload at least 1 image first
- Wait for upload to complete
- Try again

### "Failed to upload video"
- Check bucket `car-videos` exists
- Verify bucket is public
- Check RLS policies are set
- Verify env variables in `.env.local`

### Video doesn't play
- Check browser console for errors
- Verify video URL is accessible
- Check file exists in Supabase Storage
- Try opening URL directly in new tab

## File Structure

```
lib/
  video/
    generate.ts          # FFmpeg video generation
  storage/
    videos.ts           # Supabase video upload
  db/
    publish-logs.ts     # Logging operations

app/
  actions/
    video.ts            # Server action for generation

components/
  cars/
    generate-video-button.tsx  # UI component

docs/
  VIDEO_STORAGE_SETUP.md      # Detailed setup guide
```

## Video Specifications

- **Format**: MP4 (H.264)
- **Resolution**: 1080x1920 (vertical)
- **Duration**: 
  - 1 image: 8 seconds
  - Multiple images: 2.5 seconds per image
- **Transitions**: Fade (0.5 seconds)
- **Text Overlays**:
  - Make/Model/Year (top)
  - Price (center)
  - City (below price)
  - Contact Phone (bottom)
  - Watermark "AutoPost" (bottom-right)

## Next Steps

After successful video generation:

1. ✅ Test with different numbers of images (1, 3, 5, 8)
2. ✅ Test regeneration
3. ✅ Check storage usage in Supabase
4. ✅ Verify logs in publish_logs table
5. ✅ Ready for Phase 4: Meta API Integration

## Support

- **Full Documentation**: `PHASE_3_VIDEO_GENERATION.md`
- **Storage Setup**: `docs/VIDEO_STORAGE_SETUP.md`
- **FFmpeg Docs**: https://ffmpeg.org/documentation.html
- **Supabase Storage**: https://supabase.com/docs/guides/storage

## Quick Commands

```bash
# Check FFmpeg
ffmpeg -version

# Check temp directory
ls -la tmp/video-gen/

# Check Supabase bucket (via SQL)
SELECT * FROM storage.buckets WHERE name = 'car-videos';

# Check recent videos (via SQL)
SELECT name, created_at, (metadata->>'size')::bigint / 1024 / 1024 as size_mb
FROM storage.objects
WHERE bucket_id = 'car-videos'
ORDER BY created_at DESC
LIMIT 10;
