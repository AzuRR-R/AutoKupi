ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Video Path Standardization - Complete ✅

## Problem
- Multiple video files were being created per car with timestamp filenames (e.g., `1704067200000.mp4`)
- Admin page expected `${carId}/output.mp4` but actual files had different names
- This caused video loading failures and storage clutter

## Solution
Standardized all video operations to use a single path per car: `${carId}/output.mp4`

## Changes Made

### 1. lib/storage/videos.ts
**Modified `uploadCarVideo()` function:**

**Before:**
```typescript
const timestamp = Date.now();
const fileName = `${carId}/${timestamp}.mp4`;

const { data, error } = await supabase.storage
  .from('car-videos')
  .upload(fileName, videoBuffer, {
    contentType: 'video/mp4',
    upsert: false,
  });
```

**After:**
```typescript
const fileName = `${carId}/output.mp4`;

const { data, error } = await supabase.storage
  .from('car-videos')
  .upload(fileName, videoBuffer, {
    contentType: 'video/mp4',
    upsert: true, // Overwrite existing file
  });

console.log('Uploaded car video to:', fileName);
```

**Key Changes:**
- ✅ Removed timestamp-based filename generation
- ✅ Always use `${carId}/output.mp4`
- ✅ Set `upsert: true` to overwrite existing videos
- ✅ Added console log for debugging

### 2. lib/supabase/server.ts
**Added server-only protection:**

```typescript
import 'server-only';
```

**Purpose:**
- ✅ Prevents accidental import in client components
- ✅ Protects `SUPABASE_SERVICE_ROLE_KEY` from client exposure
- ✅ Ensures server-side only usage

### 3. app/admin/cars/[id]/page.tsx
**Already correct - no changes needed:**

```typescript
const videoPath = `${params.id}/output.mp4`;
const { data, error } = await supabaseAdmin.storage
  .from('car-videos')
  .createSignedUrl(videoPath, 3600);
```

**Features:**
- ✅ Uses correct path `${carId}/output.mp4`
- ✅ Generates signed URL for private bucket
- ✅ Already has `import 'server-only'`
- ✅ Service role key never exposed to client

## File Structure

### Before (Multiple files per car):
```
car-videos/
  └── {carId}/
      ├── 1704067200000.mp4
      ├── 1704067300000.mp4
      └── 1704067400000.mp4  ❌ Multiple files
```

### After (Single file per car):
```
car-videos/
  └── {carId}/
      └── output.mp4  ✅ Always the same file
```

## Behavior

### Video Generation Flow:
1. User clicks "Generate Video"
2. FFmpeg creates video from images
3. Video uploaded to `car-videos/${carId}/output.mp4`
4. If file exists, it's overwritten (`upsert: true`)
5. Database updated with video URL
6. Console logs: `"Uploaded car video to: ${carId}/output.mp4"`

### Video Display Flow:
1. Admin page loads car data
2. If `car.video_url` exists, generate signed URL
3. Signed URL created for `${carId}/output.mp4`
4. Video player displays with signed URL
5. Signed URL valid for 1 hour

## Benefits

### Storage Efficiency:
- ✅ Only 1 video file per car (not multiple)
- ✅ Automatic cleanup via overwrite
- ✅ Predictable storage usage

### Reliability:
- ✅ Consistent file paths
- ✅ No path mismatches
- ✅ Videos always load correctly

### Maintenance:
- ✅ Simple file structure
- ✅ Easy to debug
- ✅ Clear logging

## Security

### Server-Only Protection:
- ✅ `lib/supabase/server.ts` has `import 'server-only'`
- ✅ `app/admin/cars/[id]/page.tsx` has `import 'server-only'`
- ✅ Service role key never exposed to client
- ✅ Signed URLs generated server-side only

### Access Control:
- ✅ Private bucket (not public)
- ✅ Signed URLs with 1-hour expiration
- ✅ Admin-only access to video generation
- ✅ RLS policies on storage bucket

## Testing Checklist

### Critical Path:
- [ ] Generate video for a car
- [ ] Verify file uploaded to `${carId}/output.mp4`
- [ ] Check console log: "Uploaded car video to: ..."
- [ ] Verify video plays in admin page
- [ ] Regenerate video for same car
- [ ] Verify old video was overwritten (only 1 file exists)

### Storage Verification:
```bash
# Check Supabase Storage dashboard
# Navigate to: Storage → car-videos → {carId}
# Should see only: output.mp4
```

### Database Verification:
```sql
-- Check video URLs in database
SELECT id, make, model, video_url 
FROM cars 
WHERE video_url IS NOT NULL;

-- All video_url values should end with /output.mp4
```

## Cleanup (Optional)

If you have old videos with timestamp filenames, you can clean them up:

### Via Supabase Dashboard:
1. Go to Storage → car-videos
2. For each car folder, delete files that are NOT `output.mp4`

### Via SQL (Advanced):
```sql
-- List all video files
SELECT name, created_at 
FROM storage.objects 
WHERE bucket_id = 'car-videos'
ORDER BY name;

-- Delete old timestamp files (keep output.mp4)
-- Manual deletion recommended via dashboard
```

## Environment Variables

No new environment variables required. Existing variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Summary

**Files Modified:** 2 files  
**Files Created:** 1 documentation file  
**Breaking Changes:** None (backward compatible)

**Key Changes:**
- ✅ Standardized video path to `${carId}/output.mp4`
- ✅ Enabled upsert to overwrite existing videos
- ✅ Added server-only protection
- ✅ Added console logging
- ✅ Ensured consistent path usage across codebase

**Result:** Each car now has exactly ONE video file at a predictable location, making the system more reliable and storage-efficient.
