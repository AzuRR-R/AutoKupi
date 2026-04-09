ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Phase 2 Testing Guide

## Prerequisites

Before testing Phase 2, ensure you have completed Phase 1 setup:

1. ✅ Node.js installed
2. ✅ Dependencies installed (`npm install`)
3. ✅ Supabase project created
4. ✅ Database migrations applied
5. ✅ `.env.local` configured
6. ✅ Admin user created via `/setup`

## New Requirement: Supabase Storage Setup

### Create the car-images Bucket

1. Go to Supabase Dashboard → Storage
2. Click "New bucket"
3. Name: `car-images`
4. **Enable "Public bucket"** ✅
5. Click "Create bucket"

See `docs/SUPABASE_STORAGE_SETUP.md` for detailed instructions.

## Testing Steps

### 1. Start the Development Server

```bash
npm run dev
```

Open http://localhost:3000

### 2. Test Admin Login

1. Navigate to http://localhost:3000/login
2. Log in with your admin credentials
3. Should redirect to `/admin` dashboard

### 3. Test Dashboard

**Expected:**
- Statistics cards showing 0 for all counts
- "No car listings yet" message
- "New Car Listing" button visible

### 4. Test Car Creation

1. Click "New Car Listing" or navigate to `/admin/cars/new`
2. Fill in the form:
   - **Title**: "2020 BMW 320d - Excellent Condition"
   - **Make**: "BMW"
   - **Model**: "320d"
   - **Year**: 2020
   - **Mileage**: 85000
   - **Price**: 25000
   - **Currency**: BAM
   - **City**: "Sarajevo"
   - **Contact Name**: "John Doe"
   - **Contact Phone**: "+387 61 123 456"
   - **Description**: "Well maintained, full service history"
3. Click "Create Car"

**Expected:**
- Redirects to car detail page
- Shows "draft" status
- Shows 0 images
- Public slug generated (e.g., `bmw-320d-550e8400`)

### 5. Test Image Upload

On the car detail page:

1. Click "Choose File" in the Images section
2. Select 2-3 car images (JPEG/PNG, under 5MB each)
3. Wait for upload to complete

**Expected:**
- Images appear in grid
- First image marked as "Cover"
- Delete button appears on hover
- Cover image shows in dashboard

**Test Error Cases:**
- Try uploading a file > 5MB → Should show error
- Try uploading a PDF → Should show error
- Try uploading without being logged in → Should fail

### 6. Test Image Deletion

1. Hover over an image
2. Click the X button
3. Confirm deletion

**Expected:**
- Image removed from grid
- Image deleted from Supabase Storage
- Page updates automatically

### 7. Test Car Editing

1. Click "Edit Details" button
2. Change the price to 24000
3. Change the city to "Banja Luka"
4. Click "Update Car"

**Expected:**
- Redirects back to car detail page
- Shows updated information
- Slug remains the same

### 8. Test Public Car Page

1. On car detail page, click "View Public Page"
2. Opens in new tab at `/cars/{slug}`

**Expected:**
- Shows car images in gallery
- Displays all car information
- Shows price prominently
- Contact button with tel: link works
- No admin controls visible
- Responsive design works on mobile

### 9. Test Dashboard Updates

1. Navigate back to `/admin`

**Expected:**
- Statistics updated (Total: 1, Drafts: 1)
- Car appears in table
- Cover image thumbnail visible
- Status badge shows "draft"
- Image count shows correct number

### 10. Test Car Deletion

1. Go to car detail page
2. Click "Delete Car" button
3. Confirm deletion

**Expected:**
- Redirects to dashboard
- Car removed from list
- All images deleted from storage
- Statistics updated

### 11. Test Multiple Cars

Create 2-3 more cars with different:
- Makes (Toyota, Mercedes, Audi)
- Cities (Sarajevo, Banja Luka, Mostar)
- Statuses (manually change in DB or wait for Phase 3)

**Expected:**
- All cars appear in dashboard
- Statistics accurate
- Each car has unique slug
- Public pages work for all

## Common Issues & Solutions

### Issue: "Bucket not found" error

**Solution:**
1. Verify bucket name is exactly `car-images`
2. Check bucket exists in Supabase Dashboard
3. Ensure bucket is public

### Issue: Images not uploading

**Solution:**
1. Check Supabase credentials in `.env.local`
2. Verify you're logged in
3. Check browser console for errors
4. Verify file size < 5MB
5. Check file type is JPEG/PNG/WebP

### Issue: Images not displaying

**Solution:**
1. Verify bucket is public
2. Check image URL in browser
3. Look for CORS errors in console
4. Verify Supabase project URL is correct

### Issue: Can't create car

**Solution:**
1. Check all required fields are filled
2. Verify you're authenticated
3. Check browser console for validation errors
4. Verify database connection

### Issue: Public page 404

**Solution:**
1. Verify slug is correct
2. Check car exists in database
3. Verify Next.js dynamic route is working
4. Try restarting dev server

## Database Verification

You can verify data in Supabase:

1. Go to Supabase Dashboard → Table Editor
2. Check `cars` table for your entries
3. Check `car_images` table for image records
4. Verify `public_slug` is unique

## Storage Verification

1. Go to Supabase Dashboard → Storage
2. Open `car-images` bucket
3. Should see folders named with car UUIDs
4. Each folder contains uploaded images

## Success Criteria

Phase 2 is working correctly if:

- ✅ Can create cars with all fields
- ✅ Can upload multiple images per car
- ✅ Images display correctly in admin
- ✅ Can edit car details
- ✅ Can delete images
- ✅ Can delete cars
- ✅ Dashboard shows accurate statistics
- ✅ Public pages display correctly
- ✅ Slugs are unique and SEO-friendly
- ✅ All images stored in Supabase Storage
- ✅ Authentication protects admin routes

## Next Steps

Once Phase 2 testing is complete:
- ✅ Proceed to Phase 3: Video Generation
- ✅ Keep test cars for video generation testing
- ✅ Note any issues or improvements needed

## Performance Notes

- First load may be slow (cold start)
- Image uploads depend on internet speed
- Dashboard loads all cars (pagination in future)
- Public pages are fast (server-side rendered)

## Clean Up Test Data

To reset for fresh testing:

```sql
-- In Supabase SQL Editor
DELETE FROM car_images;
DELETE FROM cars;
```

Then manually delete folders from Storage bucket.

---

**Ready for Phase 3?** Ensure all Phase 2 tests pass before proceeding! 🚀
