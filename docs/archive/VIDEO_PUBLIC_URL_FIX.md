ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Video Public URL Fix - Complete ✅

## Problem
The admin car detail page was using `createSignedUrl()` which caused JWT time drift errors:
```
InvalidJWT "exp claim timestamp check failed"
```

Since the `car-videos` bucket is **PUBLIC**, signed URLs are unnecessary and cause issues.

## Solution
Replace `createSignedUrl()` with `getPublicUrl()` for direct public access.

## Changes Made

### app/admin/cars/[id]/page.tsx

#### Before (Signed URLs):
```typescript
import { createClient } from '@supabase/supabase-js';

// Create admin client with service role key
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

// Generate signed URL (causes JWT errors)
const { data, error } = await supabaseAdmin.storage
  .from('car-videos')
  .createSignedUrl(videoPath, 3600);

if (error) {
  console.error('Error generating signed URL:', error);
} else if (data?.signedUrl) {
  videoSignedUrl = data.signedUrl;
}
```

#### After (Public URLs):
```typescript
import { createClient } from '@/lib/supabase/server';

// Use regular server client (anon key)
const supabase = await createClient();

// Get public URL (no JWT, no expiration)
const { data } = supabase.storage
  .from('car-videos')
  .getPublicUrl(videoPath);

if (data?.publicUrl) {
  videoPublicUrl = data.publicUrl;
}
```

## Key Changes

### 1. Import Change
```typescript
// Before
import { createClient } from '@supabase/supabase-js';

// After
import { createClient } from '@/lib/supabase/server';
```

### 2. Client Creation
```typescript
// Before - Service role client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

// After - Regular server client
const supabase = await createClient();
```

### 3. URL Generation
```typescript
// Before - Signed URL with expiration
const { data, error } = await supabaseAdmin.storage
  .from('car-videos')
  .createSignedUrl(videoPath, 3600);

// After - Public URL (no expiration)
const { data } = supabase.storage
  .from('car-videos')
  .getPublicUrl(videoPath);
```

### 4. Variable Names
```typescript
// Before
let videoSignedUrl: string | null = null;
<video src={videoSignedUrl} />

// After
let videoPublicUrl: string | null = null;
<video src={videoPublicUrl} />
```

## Benefits

### No JWT Errors ✅
- No more "exp claim timestamp check failed"
- No time drift issues
- No token expiration problems

### Simpler Code ✅
- No service role key needed
- No expiration time parameter
- No error handling for JWT issues

### Better Performance ✅
- No JWT generation overhead
- Direct URL access
- Faster page loads

### Appropriate Security ✅
- Bucket is PUBLIC (intentional)
- Videos are meant to be publicly accessible
- No sensitive data in videos
- Still requires knowing the exact path

## Security Considerations

### Public Bucket is Correct
The `car-videos` bucket should be PUBLIC because:
- Videos are promotional content (not sensitive)
- Shared on Instagram and Facebook (already public)
- Need to be accessible by Meta Graph API
- Easier to embed and share

### Path Obscurity
While bucket is public, videos still have some protection:
- Path requires knowing exact car ID (UUID)
- Filename is always `output.mp4` (predictable but requires ID)
- No directory listing enabled
- RLS policies still apply to database records

### If Privacy Needed
If videos should be private in the future:
1. Make bucket private in Supabase dashboard
2. Revert to `createSignedUrl()` with proper JWT handling
3. Consider using service role key with time sync
4. Or use shorter expiration times (5 minutes)

## File Structure

```
car-videos/ (PUBLIC bucket)
  └── {carId}/
      └── output.mp4  ✅ Publicly accessible
```

## URL Format

### Public URL:
```
https://{project}.supabase.co/storage/v1/object/public/car-videos/{carId}/output.mp4
```

### Signed URL (old):
```
https://{project}.supabase.co/storage/v1/object/sign/car-videos/{carId}/output.mp4?token={jwt}
```

## Testing

### Verify Public Access:
1. Generate a video for a car
2. Open admin car detail page
3. Video should display without errors
4. Check browser console - no JWT errors
5. Copy video URL from Network tab
6. Open URL in new browser tab (should work)
7. Share URL with someone else (should work)

### Verify Path:
```bash
# URL should look like:
https://your-project.supabase.co/storage/v1/object/public/car-videos/{uuid}/output.mp4

# NOT like (signed):
https://your-project.supabase.co/storage/v1/object/sign/car-videos/{uuid}/output.mp4?token=...
```

## Rollback (If Needed)

If you need to make the bucket private again:

1. **Supabase Dashboard:**
   - Storage → car-videos → Settings
   - Uncheck "Public bucket"

2. **Code Changes:**
   - Revert to `createSignedUrl()`
   - Use service role key
   - Handle JWT errors properly

3. **Consider:**
   - Time synchronization issues
   - Shorter expiration times
   - Alternative authentication methods

## Summary

**Files Modified:** 1 file  
**Breaking Changes:** None  
**Security Impact:** None (bucket was already public)

**Key Improvements:**
- ✅ No more JWT time drift errors
- ✅ Simpler code (no service role key)
- ✅ Better performance (no JWT generation)
- ✅ Direct public URLs
- ✅ No expiration issues

**Result:** Videos now load reliably using public URLs from the public `car-videos` bucket, eliminating JWT-related errors.
