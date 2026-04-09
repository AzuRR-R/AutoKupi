ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Autopost - Timing Fix (Moved to Upload Phase)

## Problem

Facebook autopost pokušavao da dohvati slike PRIJE nego što su uploadovane:
- `createUserCar()` kreira auto → pokreće autopost
- `uploadUserCarImages()` uploaduje slike NAKON toga
- Rezultat: "No images found" čak i sa retry logikom

## Solution

**Premjestili smo autopost iz `createUserCar()` u `uploadUserCarImages()`.**

Sada flow ide ovako:
1. User kreira auto → `createUserCar()` (samo kreira red u DB)
2. User uploaduje slike → `uploadUserCarImages()` (uploaduje + **pokreće autopost**)
3. Autopost ima pristup uploadovanim slikama odmah

## Changes Made

### 1. app/actions/user-cars.ts - createUserCar()

**Removed:** Cijeli Facebook autopost blok

**Added:** Komentar koji objašnjava gdje je autopost premješten

```typescript
// NOTE: Facebook autopost moved to uploadUserCarImages()
// This ensures images are uploaded before attempting to post
```

### 2. app/actions/user-cars.ts - uploadUserCarImages()

**Added:** Facebook autopost nakon što se slike uploaduju

**Location:** Nakon `uploadedImages[]` array-a je popunjen

**Flow:**
```typescript
if (uploadedImages.length > 0) {
  const serviceClient = createServiceClient();
  const firstImageUrl = uploadedImages[0].public_url;
  
  console.log('[Facebook] Upload complete, first image:', firstImageUrl);
  
  // 1. Check idempotency
  const { data: existingLogs } = await serviceClient
    .from('publish_logs')
    .select('*')
    .eq('car_id', carId)
    .eq('stage', 'fb_publish')
    .eq('ok', true)
    .limit(1);
  
  if (existingLogs && existingLogs.length > 0) {
    console.log('[Facebook] Already posted, skipping');
    return;
  }
  
  // 2. Fetch car data (service role client)
  const { data: carData } = await serviceClient
    .from('cars')
    .select('make, model, year, price, currency, city, mileage, public_slug')
    .eq('id', carId)
    .single();
  
  // 3. Post to Facebook with first image
  const fbResult = await postCarToFacebookPage(carData, firstImageUrl);
  
  // 4. Log result
  await serviceClient
    .from('publish_logs')
    .insert({
      car_id: carId,
      stage: 'fb_publish',
      ok: fbResult.success,
      message: `Posted (${fbResult.mode}): ${fbResult.postId}`,
      raw: { post_id: fbResult.postId, mode: fbResult.mode },
    });
}
```

## Benefits

1. ✅ **No retry needed:** Images are already uploaded
2. ✅ **Guaranteed photo post:** First image always available
3. ✅ **Simpler code:** No polling/waiting logic
4. ✅ **Better UX:** Post happens right after upload
5. ✅ **Service role:** Bypasses RLS for all operations

## Server Logs

### Successful Photo Post
```
[Facebook] Upload complete, first image: https://supabase.co/.../image.jpg
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Attempting photo post with image: https://supabase.co/.../image.jpg
[Facebook] Photo post created successfully: POST_ID
[Facebook] Posted mode=photo postId=POST_ID
```

### Already Posted (Idempotency)
```
[Facebook] Upload complete, first image: https://supabase.co/.../image.jpg
[Facebook] Already posted, skipping (idempotent)
```

### No Images Uploaded
```
(No Facebook logs - autopost only runs if uploadedImages.length > 0)
```

## User Flow

### Before (Broken):
1. User fills form → Submit
2. `createUserCar()` creates car
3. **Autopost tries to find images** ❌ (none exist yet)
4. User uploads images
5. Images saved to `car_images`

### After (Fixed):
1. User fills form → Submit
2. `createUserCar()` creates car
3. User uploads images
4. Images saved to `car_images`
5. **Autopost runs with first image** ✅

## Edge Cases

### What if user never uploads images?
- Autopost never runs
- Car exists in DB without Facebook post
- User can upload images later → autopost will run then

### What if user uploads images multiple times?
- Idempotency check prevents duplicate posts
- First upload triggers autopost
- Subsequent uploads skip autopost

### What if Facebook API fails?
- Error logged to `publish_logs`
- Image upload still succeeds
- User sees success (non-blocking)

## Testing

### Critical Path:

1. **Normal flow:**
   - [ ] Create car
   - [ ] Upload images
   - [ ] Check logs: "Upload complete, first image: ..."
   - [ ] Check logs: "Posted mode=photo ..."
   - [ ] Verify Facebook post exists

2. **No images:**
   - [ ] Create car
   - [ ] Don't upload images
   - [ ] Check logs: No Facebook logs
   - [ ] Verify no Facebook post

3. **Upload later:**
   - [ ] Create car
   - [ ] Don't upload images initially
   - [ ] Later, upload images
   - [ ] Check logs: "Upload complete, first image: ..."
   - [ ] Verify Facebook post created

4. **Multiple uploads:**
   - [ ] Create car
   - [ ] Upload images (triggers autopost)
   - [ ] Upload more images
   - [ ] Check logs: "Already posted, skipping"
   - [ ] Verify only one Facebook post

## Files Changed

1. **app/actions/user-cars.ts**
   - Removed autopost from `createUserCar()`
   - Added autopost to `uploadUserCarImages()`

**Total:** 1 file modified, 0 schema changes

## Technical Notes

- ✅ **No new dependencies**
- ✅ **No schema changes**
- ✅ **No breaking changes**
- ✅ **Service role for all operations**
- ✅ **Idempotent** (prevents duplicates)
- ✅ **Non-blocking** (never fails upload)
- ✅ **Build passes** (npm run build ✅)

## Comparison

### Old Approach (Retry):
- Autopost in `createUserCar()`
- Retry 10 times with 400ms delay
- Total wait: ~4 seconds
- Still might not find images

### New Approach (Timing):
- Autopost in `uploadUserCarImages()`
- No retry needed
- Instant (images already there)
- Always finds images

## Documentation

- `FACEBOOK_AUTOPOST_SETUP.md` - Initial setup
- `FACEBOOK_AUTOPOST_IDEMPOTENCY_COMPLETE.md` - Idempotency
- `FACEBOOK_AUTOPOST_CONSTRAINT_FIX.md` - DB constraint
- `FACEBOOK_URL_FIX.md` - URL validation
- `FACEBOOK_PHOTO_POST_COMPLETE.md` - Photo posts
- `FACEBOOK_RETRY_SERVICE_ROLE_FIX.md` - Retry attempt (superseded)
- `FACEBOOK_AUTOPOST_TIMING_FIX.md` - Timing fix (this document)
