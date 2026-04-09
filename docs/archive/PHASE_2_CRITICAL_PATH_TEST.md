ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Phase 2 Critical Path Testing Checklist

## Prerequisites
- ✅ Node.js and dependencies installed
- ✅ Dev server running (`npm run dev`)
- ✅ Supabase project configured
- ✅ Database migrations applied
- ✅ Admin user created

## Critical Path Tests

### 1. Supabase Storage Setup
**Before testing, verify:**

```sql
-- In Supabase SQL Editor, verify bucket exists:
SELECT * FROM storage.buckets WHERE name = 'car-images';
```

**Create bucket if missing:**
1. Go to Supabase Dashboard → Storage
2. Click "New bucket"
3. Name: `car-images`
4. ✅ Enable "Public bucket"
5. Click "Create bucket"

**Verify RLS policies exist:**
```sql
-- Check policies
SELECT * FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';
```

### 2. Admin CRUD Operations

#### Test 1: Create Car
1. Navigate to http://localhost:3000/admin
2. Click "New Car Listing"
3. Fill form:
   - Title: "2020 BMW 320d"
   - Make: "BMW"
   - Model: "320d"
   - Year: 2020
   - Price: 25000
   - City: "Sarajevo"
   - Contact Name: "Test User"
   - Contact Phone: "+387 61 123 456"
4. Click "Create Car"

**Expected:**
- ✅ Redirects to car detail page
- ✅ Shows "draft" status
- ✅ Slug generated (e.g., `bmw-320d-abc12345`)

**If fails:** Check browser console for errors

#### Test 2: Edit Car
1. On car detail page, click "Edit Details"
2. Change price to 24000
3. Click "Update Car"

**Expected:**
- ✅ Redirects back to detail page
- ✅ Shows updated price

#### Test 3: Delete Car (Do this last)
1. On car detail page, click "Delete Car"
2. Confirm deletion

**Expected:**
- ✅ Redirects to dashboard
- ✅ Car removed from list

### 3. Image Upload

#### Test 4: Upload Single Image
1. Create a new car (or use existing)
2. On car detail page, scroll to "Images" section
3. Click "Choose File"
4. Select 1 car image (JPEG/PNG, <5MB)
5. Wait for upload

**Expected:**
- ✅ Image appears in grid
- ✅ Marked as "Cover"
- ✅ Delete button visible on hover

**If fails:** 
- Check Supabase Storage bucket exists
- Verify bucket is public
- Check browser console

#### Test 5: Upload Multiple Images
1. Click "Choose File" again
2. Select 2-3 more images
3. Wait for uploads

**Expected:**
- ✅ All images appear in grid
- ✅ First image still marked "Cover"
- ✅ Images numbered correctly

#### Test 6: Delete Image
1. Hover over an image (not the cover)
2. Click X button
3. Confirm deletion

**Expected:**
- ✅ Image removed from grid
- ✅ Page updates automatically

**Verify in Supabase:**
- Go to Storage → car-images
- Check folder for car ID
- Verify deleted image is gone

### 4. Public Car Page

#### Test 7: View Public Page
1. On car detail page, click "View Public Page"
2. Opens in new tab at `/cars/[slug]`

**Expected:**
- ✅ Images display in gallery
- ✅ Car details visible (make, model, year, price)
- ✅ Contact button works (tel: link)
- ✅ No admin controls visible
- ✅ Responsive on mobile (resize browser)

**If fails:**
- Check slug is correct
- Verify car exists in database
- Check browser console

### 5. Dashboard Verification

#### Test 8: Dashboard Stats
1. Navigate to `/admin`

**Expected:**
- ✅ Statistics show correct counts
- ✅ Car appears in table
- ✅ Cover image thumbnail visible
- ✅ Status badge correct
- ✅ Image count accurate
- ✅ "View" and "Public" links work

### 6. Storage Verification

#### Test 9: Verify Storage Structure
1. Go to Supabase Dashboard → Storage
2. Open `car-images` bucket
3. Find folder with car UUID

**Expected:**
- ✅ Folder named with car UUID
- ✅ Images inside folder
- ✅ Filenames: `{timestamp}-{order}.{ext}`
- ✅ Public URLs accessible (copy URL, open in browser)

**Example structure:**
```
car-images/
└── 550e8400-e29b-41d4-a716-446655440000/
    ├── 1704067200000-0.jpg
    ├── 1704067200000-1.jpg
    └── 1704067200000-2.jpg
```

## Common Issues & Quick Fixes

### Issue: "Bucket not found"
**Fix:**
```sql
-- Create bucket via SQL
INSERT INTO storage.buckets (id, name, public)
VALUES ('car-images', 'car-images', true);
```

### Issue: Images not uploading
**Fix:**
1. Check `.env.local` has correct Supabase credentials
2. Verify you're logged in
3. Check file size < 5MB
4. Try different image

### Issue: Public page 404
**Fix:**
1. Check slug in database
2. Restart dev server
3. Clear browser cache

### Issue: Images not displaying
**Fix:**
1. Verify bucket is public
2. Check image URL in browser
3. Look for CORS errors in console

## Success Criteria

Phase 2 critical path passes if:
- ✅ Can create car
- ✅ Can edit car
- ✅ Can delete car
- ✅ Can upload images
- ✅ Can delete images
- ✅ Public page displays correctly
- ✅ Dashboard shows accurate data
- ✅ Storage structure is correct

## After Testing

Once critical path passes:
1. Note any issues found
2. Fix critical bugs
3. Proceed to Phase 3 (Video Generation)

## Quick Test Commands

```bash
# Start dev server
npm run dev

# Check for TypeScript errors
npx tsc --noEmit

# Check for linting issues
npm run lint
```

## Test Data Cleanup

To reset test data:
```sql
-- In Supabase SQL Editor
DELETE FROM car_images;
DELETE FROM cars;
```

Then manually delete folders from Storage bucket.

---

**Ready to test?** Follow this checklist step by step and report any failures.
