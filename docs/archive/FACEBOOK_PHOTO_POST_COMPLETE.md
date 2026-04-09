ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Photo Post Implementation - COMPLETE

## Summary

Implemented Facebook photo post functionality that automatically posts the first car image to Facebook Page when a user publishes a listing.

## Changes Made

### 1. lib/social/facebook.ts

**Added photo post support:**

- Updated function signature to accept optional `imageUrl` parameter
- Added `mode` to return type (`'photo' | 'feed'`)
- Implemented photo post logic using `/photos` endpoint
- Fallback to text post if photo fails
- URL validation for both listing link and image URL

**Flow:**
1. If `imageUrl` provided → try photo post first
2. Validate image URL
3. POST to `/v18.0/{PAGE_ID}/photos` with:
   - `url`: image URL
   - `caption`: formatted message with listing link
   - `access_token`: page token
4. If photo succeeds → return `{ success: true, postId, mode: 'photo' }`
5. If photo fails → fallback to text post (`/feed`)
6. Return `{ success: true, postId, mode: 'feed' }`

### 2. app/actions/user-cars.ts

**Added image fetching:**

- Query `car_images` table for first image:
  ```sql
  SELECT public_url
  FROM car_images
  WHERE car_id = car.id
  ORDER BY created_at ASC
  LIMIT 1
  ```
- Pass `firstImageUrl` to `postCarToFacebookPage()`
- Log post mode (`photo` or `feed`) in `publish_logs`
- Store mode in `raw` field for tracking

**Logging:**
```typescript
{
  car_id: "uuid",
  stage: "fb_publish",
  ok: true,
  message: "Posted to Facebook Page (photo): POST_ID",
  raw: {
    post_id: "POST_ID",
    mode: "photo"
  }
}
```

## Features

### Photo Post
- ✅ Uses first uploaded image from `car_images` table
- ✅ Posts to `/photos` endpoint (better engagement)
- ✅ Includes caption with car details + listing link
- ✅ Validates image URL before posting
- ✅ Logs mode as `'photo'`

### Text Post (Fallback)
- ✅ Used when no image available
- ✅ Used when photo post fails
- ✅ Posts to `/feed` endpoint with link preview
- ✅ Logs mode as `'feed'`

### Idempotency
- ✅ Checks `publish_logs` before posting
- ✅ Skips if already posted successfully
- ✅ Uses `fb_publish` stage (DB constraint compliant)

### Non-blocking
- ✅ Never fails publish if Facebook fails
- ✅ Logs all errors to `publish_logs`
- ✅ User always sees success

## API Endpoints Used

### Photo Post
```
POST https://graph.facebook.com/v18.0/{PAGE_ID}/photos
Content-Type: application/x-www-form-urlencoded

url={IMAGE_URL}&caption={CAPTION}&access_token={TOKEN}
```

**Response:**
```json
{
  "id": "PAGE_ID_PHOTO_ID",
  "post_id": "PAGE_ID_POST_ID"
}
```

### Text Post (Fallback)
```
POST https://graph.facebook.com/v18.0/{PAGE_ID}/feed
Content-Type: application/x-www-form-urlencoded

message={MESSAGE}&link={LISTING_URL}&access_token={TOKEN}
```

**Response:**
```json
{
  "id": "PAGE_ID_POST_ID"
}
```

## Server Logs

### With Image (Photo Post)
```
[Facebook] Found first image: https://supabase.co/.../image.jpg
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Attempting photo post with image: https://supabase.co/.../image.jpg
[Facebook] Photo post created successfully: PAGE_ID_POST_ID
[Facebook] Post created successfully: PAGE_ID_POST_ID mode: photo
```

### Without Image (Text Post)
```
[Facebook] No images found for car
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Using text post (feed)
[Facebook] Feed post created successfully: PAGE_ID_POST_ID
[Facebook] Post created successfully: PAGE_ID_POST_ID mode: feed
```

### Photo Failed (Fallback)
```
[Facebook] Found first image: https://invalid-url.com/image.jpg
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Attempting photo post with image: https://invalid-url.com/image.jpg
[Facebook] Photo post failed, falling back to text post: Invalid image URL
[Facebook] Using text post (feed)
[Facebook] Feed post created successfully: PAGE_ID_POST_ID
[Facebook] Post created successfully: PAGE_ID_POST_ID mode: feed
```

## Database Queries

### Check Post Mode Distribution
```sql
SELECT 
  raw->>'mode' as post_mode,
  COUNT(*) as count
FROM publish_logs
WHERE stage = 'fb_publish' AND ok = true
GROUP BY raw->>'mode';
```

**Expected output:**
```
 post_mode | count
-----------+-------
 photo     |    15
 feed      |     3
```

### Recent Posts with Mode
```sql
SELECT 
  pl.created_at,
  pl.ok,
  pl.message,
  pl.raw->>'mode' as mode,
  pl.raw->>'post_id' as post_id,
  c.make,
  c.model
FROM publish_logs pl
JOIN cars c ON c.id = pl.car_id
WHERE pl.stage = 'fb_publish'
ORDER BY pl.created_at DESC
LIMIT 10;
```

## Testing Required

**No automated tests were run.** Manual testing needed:

### Critical Path:

1. **With Image:**
   - [ ] Upload car with images
   - [ ] Publish listing
   - [ ] Check server logs for "Photo post created"
   - [ ] Verify Facebook post has image
   - [ ] Check `publish_logs` for mode='photo'

2. **Without Image:**
   - [ ] Create car without images
   - [ ] Publish listing
   - [ ] Check server logs for "Using text post (feed)"
   - [ ] Verify Facebook post is text with link preview
   - [ ] Check `publish_logs` for mode='feed'

3. **Invalid Image URL:**
   - [ ] Manually insert invalid image URL in `car_images`
   - [ ] Publish listing
   - [ ] Check logs for "Photo post failed, falling back"
   - [ ] Verify Facebook post is text (fallback worked)
   - [ ] Check `publish_logs` for mode='feed'

4. **Idempotency:**
   - [ ] Publish car (photo post succeeds)
   - [ ] Try to trigger same car again
   - [ ] Should skip with "Already posted"
   - [ ] No duplicate on Facebook

5. **Multiple Cars:**
   - [ ] User A publishes with image → photo post
   - [ ] User B publishes without image → text post
   - [ ] Both work independently

## Benefits

1. **Better Engagement:** Photo posts get more visibility on Facebook
2. **Automatic Fallback:** Never fails if image unavailable
3. **Flexible:** Works with or without images
4. **Trackable:** Mode logged in database
5. **Non-breaking:** Existing functionality unchanged

## Environment Variables

Same as before:

```bash
PUBLIC_SITE_URL=https://your-domain.com
FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token
```

## Files Changed

1. **lib/social/facebook.ts** - Added photo post logic with fallback
2. **app/actions/user-cars.ts** - Fetch first image and pass to helper

**Total:** 2 files modified, 0 schema changes

## Technical Notes

- ✅ **No new dependencies**
- ✅ **No schema changes**
- ✅ **No breaking changes**
- ✅ **DB constraint compliant** (uses `fb_publish`)
- ✅ **Server-side only** (tokens never exposed)
- ✅ **Works for all users**
- ✅ **Idempotent**
- ✅ **Non-blocking**
- ✅ **Automatic fallback**

## Complete Feature Set

**Facebook Page Autopost now includes:**

1. ✅ **Photo posts** (first car image)
2. ✅ **Text posts** (fallback when no image)
3. ✅ **Idempotency** (prevents duplicates)
4. ✅ **DB constraint compliance** (uses `fb_publish`)
5. ✅ **Safe URL building** (protocol, validation)
6. ✅ **Debug logging** (mode, URLs, errors)
7. ✅ **Non-blocking** (never fails publish)
8. ✅ **Privacy-friendly** (no user contact info)
9. ✅ **Server-side only** (tokens secure)
10. ✅ **Works for all users** (not admin-only)
