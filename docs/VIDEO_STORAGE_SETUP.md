# Video Storage Setup Guide

This guide explains how to set up the Supabase Storage bucket for car videos.

## Prerequisites

- Supabase project created
- Admin access to Supabase dashboard

## Step 1: Create Storage Bucket

1. Go to your Supabase project dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New bucket**
4. Configure the bucket:
   - **Name**: `car-videos`
   - **Public bucket**: ✅ **ON** (for MVP - videos are publicly accessible)
   - **File size limit**: 50 MB (adjust as needed)
   - **Allowed MIME types**: `video/mp4` (optional, for validation)

5. Click **Create bucket**

## Step 2: Set Up Storage Policies

### Policy 1: Public Read Access

Allow anyone to read/download videos:

```sql
CREATE POLICY "Public read access for car videos"
ON storage.objects FOR SELECT
USING (bucket_id = 'car-videos');
```

**Via Dashboard:**
1. Go to Storage → car-videos → Policies
2. Click **New policy**
3. Select **For full customization**
4. Policy name: `Public read access for car videos`
5. Allowed operation: `SELECT`
6. Policy definition:
   ```sql
   bucket_id = 'car-videos'
   ```
7. Click **Review** → **Save policy**

### Policy 2: Authenticated Insert

Allow authenticated users to upload videos:

```sql
CREATE POLICY "Authenticated users can upload videos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);
```

**Via Dashboard:**
1. Click **New policy**
2. Select **For full customization**
3. Policy name: `Authenticated users can upload videos`
4. Allowed operation: `INSERT`
5. Policy definition:
   ```sql
   bucket_id = 'car-videos' AND auth.role() = 'authenticated'
   ```
6. Click **Review** → **Save policy**

### Policy 3: Authenticated Delete

Allow authenticated users to delete videos:

```sql
CREATE POLICY "Authenticated users can delete videos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);
```

**Via Dashboard:**
1. Click **New policy**
2. Select **For full customization**
3. Policy name: `Authenticated users can delete videos`
4. Allowed operation: `DELETE`
5. Policy definition:
   ```sql
   bucket_id = 'car-videos' AND auth.role() = 'authenticated'
   ```
6. Click **Review** → **Save policy**

## Step 3: Verify Setup

### Test Upload (via SQL Editor)

```sql
-- Check if bucket exists
SELECT * FROM storage.buckets WHERE name = 'car-videos';

-- Check policies
SELECT * FROM storage.policies WHERE bucket_id = 'car-videos';
```

### Test from Application

1. Create a car listing
2. Upload images
3. Click "Generate Video"
4. Check Storage → car-videos for the uploaded file

## File Structure

Videos are stored with the following path structure:

```
car-videos/
  └── {carId}/
      └── {timestamp}.mp4
```

Example:
```
car-videos/
  └── 123e4567-e89b-12d3-a456-426614174000/
      └── 1704067200000.mp4
```

## Storage Limits

### Free Tier
- **Storage**: 1 GB
- **Bandwidth**: 2 GB/month
- **File uploads**: Unlimited

### Pro Tier
- **Storage**: 100 GB included
- **Bandwidth**: 200 GB/month included
- **Additional**: $0.021/GB storage, $0.09/GB bandwidth

## Security Considerations

### For MVP (Current Setup)
- ✅ Public read access (videos are publicly accessible)
- ✅ Authenticated upload/delete only
- ✅ Simple and fast for development

### For Production (Recommended)
Consider these enhancements:

1. **Signed URLs**: Use temporary signed URLs instead of public access
   ```typescript
   const { data } = await supabase.storage
     .from('car-videos')
     .createSignedUrl('path/to/video.mp4', 3600); // 1 hour
   ```

2. **Row Level Security**: Tie video access to car ownership
   ```sql
   CREATE POLICY "Users can only access their own car videos"
   ON storage.objects FOR SELECT
   USING (
     bucket_id = 'car-videos' 
     AND (storage.foldername(name))[1] IN (
       SELECT id::text FROM cars WHERE user_id = auth.uid()
     )
   );
   ```

3. **File Size Validation**: Add file size limits in bucket settings

4. **MIME Type Validation**: Restrict to video/mp4 only

5. **Virus Scanning**: Integrate with virus scanning service

## Troubleshooting

### Error: "new row violates row-level security policy"

**Cause**: Missing or incorrect storage policies

**Solution**:
1. Check if policies exist: `SELECT * FROM storage.policies WHERE bucket_id = 'car-videos'`
2. Verify user is authenticated
3. Re-create policies using SQL above

### Error: "Bucket not found"

**Cause**: Bucket doesn't exist or wrong name

**Solution**:
1. Check bucket name is exactly `car-videos`
2. Verify bucket exists in Storage dashboard
3. Check environment variables

### Error: "File too large"

**Cause**: File exceeds bucket size limit

**Solution**:
1. Go to Storage → car-videos → Settings
2. Increase file size limit
3. Or optimize video compression in FFmpeg settings

### Videos not accessible publicly

**Cause**: Bucket not set to public or missing read policy

**Solution**:
1. Go to Storage → car-videos → Settings
2. Enable "Public bucket"
3. Add public read policy (see above)

## Cleanup

To remove old videos and free up space:

```typescript
// Delete videos older than 30 days
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

const { data: oldVideos } = await supabase.storage
  .from('car-videos')
  .list('', {
    sortBy: { column: 'created_at', order: 'asc' }
  });

const filesToDelete = oldVideos
  .filter(file => new Date(file.created_at) < thirtyDaysAgo)
  .map(file => file.name);

await supabase.storage
  .from('car-videos')
  .remove(filesToDelete);
```

## Monitoring

### Check Storage Usage

```sql
-- Total storage used
SELECT 
  bucket_id,
  COUNT(*) as file_count,
  SUM(metadata->>'size')::bigint / 1024 / 1024 as total_mb
FROM storage.objects
WHERE bucket_id = 'car-videos'
GROUP BY bucket_id;
```

### Recent Uploads

```sql
-- Recent video uploads
SELECT 
  name,
  created_at,
  (metadata->>'size')::bigint / 1024 / 1024 as size_mb
FROM storage.objects
WHERE bucket_id = 'car-videos'
ORDER BY created_at DESC
LIMIT 10;
```

## Next Steps

After setting up storage:

1. ✅ Install FFmpeg: `brew install ffmpeg`
2. ✅ Test video generation locally
3. ✅ Verify videos upload to Supabase
4. ✅ Check public URLs work
5. ✅ Monitor storage usage

## Support

For issues:
- Check Supabase Storage docs: https://supabase.com/docs/guides/storage
- Review error logs in Supabase dashboard
- Check browser console for client-side errors
- Verify FFmpeg is installed: `ffmpeg -version`
