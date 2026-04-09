# Supabase Storage Setup Guide

This guide will help you set up Supabase Storage buckets for the AutoPost MVP application.

## Prerequisites

- Supabase project created (see SUPABASE_SETUP.md)
- Supabase dashboard access

## Storage Buckets

The application requires one storage bucket:

### 1. car-images (Public Bucket)

This bucket stores all car listing images.

## Setup Steps

### Step 1: Create the car-images Bucket

1. Go to your Supabase Dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New bucket**
4. Configure the bucket:
   - **Name**: `car-images`
   - **Public bucket**: ✅ **Enabled** (check this box)
   - **File size limit**: 5 MB (recommended)
   - **Allowed MIME types**: Leave empty or specify: `image/jpeg, image/jpg, image/png, image/webp`

5. Click **Create bucket**

### Step 2: Verify Bucket Settings

1. Click on the `car-images` bucket
2. Go to **Policies** tab
3. You should see default policies for public buckets

### Step 3: Set Up Storage Policies (If Needed)

If the bucket is not public or you need custom policies:

#### Policy 1: Public Read Access

```sql
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'car-images');
```

#### Policy 2: Authenticated Upload

```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'car-images');
```

#### Policy 3: Authenticated Update

```sql
CREATE POLICY "Authenticated users can update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'car-images');
```

#### Policy 4: Authenticated Delete

```sql
CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'car-images');
```

### Step 4: Test Upload

You can test the bucket by uploading a test image:

1. Go to the `car-images` bucket
2. Click **Upload file**
3. Select a test image
4. After upload, click on the file
5. Copy the public URL
6. Open the URL in a browser to verify public access

## Folder Structure

The application organizes images by car ID:

```
car-images/
├── {car-id-1}/
│   ├── {timestamp}-0.jpg
│   ├── {timestamp}-1.jpg
│   └── {timestamp}-2.jpg
├── {car-id-2}/
│   ├── {timestamp}-0.jpg
│   └── {timestamp}-1.jpg
└── ...
```

## File Naming Convention

Files are named using the pattern:
```
{car-id}/{timestamp}-{sort-order}.{extension}
```

Example:
```
550e8400-e29b-41d4-a716-446655440000/1704067200000-0.jpg
```

## Storage Limits

### Free Tier Limits
- **Storage**: 1 GB
- **Bandwidth**: 2 GB/month
- **File size**: Up to 50 MB per file (we limit to 5 MB in the app)

### Recommended Limits for Production
- Set file size limit to 5 MB per image
- Monitor storage usage in Supabase dashboard
- Consider upgrading to Pro plan if you exceed limits

## Troubleshooting

### Issue: Images not uploading

**Solution:**
1. Check that the bucket exists and is named exactly `car-images`
2. Verify the bucket is set to public
3. Check your Supabase credentials in `.env.local`
4. Verify RLS policies allow authenticated uploads

### Issue: Images not displaying

**Solution:**
1. Verify the bucket is public
2. Check the public URL format: `https://{project-ref}.supabase.co/storage/v1/object/public/car-images/{path}`
3. Check browser console for CORS errors
4. Verify the image file exists in the bucket

### Issue: "Bucket not found" error

**Solution:**
1. Double-check the bucket name is exactly `car-images` (case-sensitive)
2. Verify you're using the correct Supabase project
3. Check that the bucket was created successfully

### Issue: Permission denied

**Solution:**
1. Verify you're authenticated (logged in)
2. Check RLS policies allow your user to upload
3. Verify the `SUPABASE_SERVICE_ROLE_KEY` is set correctly for server-side operations

## Security Best Practices

1. **Always validate file types** on the server before uploading
2. **Limit file sizes** to prevent abuse (5 MB recommended)
3. **Use authenticated uploads** - never allow anonymous uploads
4. **Scan uploaded files** for malware in production
5. **Monitor storage usage** to prevent unexpected costs
6. **Use signed URLs** for sensitive content (not needed for public car images)

## Next Steps

After setting up storage:

1. ✅ Verify bucket is created and public
2. ✅ Test image upload from the admin panel
3. ✅ Verify images display on public car pages
4. ✅ Monitor storage usage in Supabase dashboard

## Additional Resources

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [Storage Policies Guide](https://supabase.com/docs/guides/storage/security/access-control)
- [Storage Limits](https://supabase.com/docs/guides/storage/limits)
