ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Autopost - Retry Logic & Service Role Fix

## Problem

Facebook autopost log pokazivao "No images found for car" iako slike postoje u `car_images` tabeli.

**Root causes:**
1. **RLS (Row Level Security):** User session client ne može čitati `car_images` zbog RLS politika
2. **Timing:** Slike se možda insertuju nakon što autopost pokuša da ih dohvati
3. **publish_logs:** Koristio user client umjesto service role

## Solution

### 1. Service Role Client

Koristimo `createServiceClient()` koji ima `SUPABASE_SERVICE_ROLE_KEY` i **zaobilazi RLS**.

**lib/supabase/server.ts** već ima:
```typescript
export function createServiceClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { cookies: {} }
  );
}
```

### 2. Retry Logic with Polling

Dodali smo `fetchFirstCarImageWithRetry()` funkciju koja:
- Pokušava do 10 puta
- Čeka 400ms između pokušaja
- Koristi service role client (zaobilazi RLS)
- Loguje svaki pokušaj

```typescript
async function fetchFirstCarImageWithRetry(carId: string, maxAttempts = 10): Promise<string | null> {
  const serviceClient = createServiceClient();
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`[Facebook] Image lookup attempt ${attempt}/${maxAttempts}...`);
    
    const { data: images, error } = await serviceClient
      .from('car_images')
      .select('public_url')
      .eq('car_id', carId)
      .order('created_at', { ascending: true })
      .limit(1);
    
    if (error) {
      console.warn(`[Facebook] Error fetching image (attempt ${attempt}):`, error);
    } else if (images && images.length > 0) {
      console.log(`[Facebook] Image found on attempt ${attempt}:`, images[0].public_url);
      return images[0].public_url;
    } else {
      console.log(`[Facebook] No image found on attempt ${attempt}`);
    }
    
    if (attempt < maxAttempts) {
      await sleep(400); // 400ms wait
    }
  }
  
  console.log('[Facebook] No image found after all attempts');
  return null;
}
```

### 3. Service Role for publish_logs

Sve operacije sa `publish_logs` sada koriste service role client:

**Idempotency check:**
```typescript
const serviceClient = createServiceClient();

const { data: existingLogs } = await serviceClient
  .from('publish_logs')
  .select('*')
  .eq('car_id', car.id)
  .eq('stage', 'fb_publish')
  .eq('ok', true)
  .order('created_at', { ascending: false })
  .limit(1);
```

**Success log:**
```typescript
await serviceClient
  .from('publish_logs')
  .insert({
    car_id: car.id,
    stage: 'fb_publish',
    ok: true,
    message: `Posted to Facebook Page (${fbResult.mode}): ${fbResult.postId}`,
    raw: { 
      post_id: fbResult.postId,
      mode: fbResult.mode,
    },
  });
```

**Failure log:**
```typescript
await serviceClient
  .from('publish_logs')
  .insert({
    car_id: car.id,
    stage: 'fb_publish',
    ok: false,
    message: `Failed to post: ${fbResult.error}`,
    raw: { error: fbResult.error },
  });
```

## Changes Made

### app/actions/user-cars.ts

**Added:**
1. Import `createServiceClient`
2. Helper function `sleep(ms)`
3. Helper function `fetchFirstCarImageWithRetry(carId, maxAttempts)`
4. Use service role client for:
   - Idempotency check (read `publish_logs`)
   - Image fetching with retry (read `car_images`)
   - Logging results (write `publish_logs`)

**Removed:**
- `getLatestLogForStage()` call (replaced with direct service client query)
- `addPublishLog()` calls (replaced with direct service client inserts)
- User session client for `car_images` query

## Server Logs

### With Retry (Image Found)
```
[Facebook] Image lookup attempt 1/10...
[Facebook] No image found on attempt 1
[Facebook] Image lookup attempt 2/10...
[Facebook] No image found on attempt 2
[Facebook] Image lookup attempt 3/10...
[Facebook] Image found on attempt 3: https://supabase.co/.../image.jpg
[Facebook] Using image: https://supabase.co/.../image.jpg
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Attempting photo post with image: https://supabase.co/.../image.jpg
[Facebook] Photo post created successfully: POST_ID
[Facebook] Posted mode=photo postId=POST_ID
```

### No Image After Retry
```
[Facebook] Image lookup attempt 1/10...
[Facebook] No image found on attempt 1
[Facebook] Image lookup attempt 2/10...
[Facebook] No image found on attempt 2
...
[Facebook] Image lookup attempt 10/10...
[Facebook] No image found on attempt 10
[Facebook] No image found after all attempts
[Facebook] No image available, will use text post
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Using text post (feed)
[Facebook] Feed post created successfully: POST_ID
[Facebook] Posted mode=feed postId=POST_ID
```

### Image Found Immediately
```
[Facebook] Image lookup attempt 1/10...
[Facebook] Image found on attempt 1: https://supabase.co/.../image.jpg
[Facebook] Using image: https://supabase.co/.../image.jpg
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc
[Facebook] Attempting photo post with image: https://supabase.co/.../image.jpg
[Facebook] Photo post created successfully: POST_ID
[Facebook] Posted mode=photo postId=POST_ID
```

## Benefits

1. **✅ Bypasses RLS:** Service role client can read `car_images` regardless of RLS policies
2. **✅ Handles timing:** Retry logic waits for images to be inserted
3. **✅ Reliable logging:** Service role ensures `publish_logs` writes always succeed
4. **✅ Better debugging:** Detailed logs show each retry attempt
5. **✅ Graceful fallback:** If no image after 10 attempts, uses text post

## Configuration

### Environment Variables

Required in `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # ← IMPORTANT!

# Facebook
PUBLIC_SITE_URL=https://your-domain.com
FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token
```

**⚠️ CRITICAL:** `SUPABASE_SERVICE_ROLE_KEY` must be set for this to work!

## Retry Parameters

Current settings:
- **Max attempts:** 10
- **Delay between attempts:** 400ms
- **Total max wait time:** ~4 seconds (10 attempts × 400ms)

Can be adjusted in `fetchFirstCarImageWithRetry()` function.

## Testing

### Test Scenarios:

1. **Image uploaded before publish:**
   - [ ] Upload images first
   - [ ] Then publish car
   - [ ] Should find image on attempt 1
   - [ ] Should post photo to Facebook

2. **Image uploaded during publish:**
   - [ ] Publish car (triggers autopost)
   - [ ] Images upload slightly after
   - [ ] Should find image on attempt 2-5
   - [ ] Should post photo to Facebook

3. **No images:**
   - [ ] Publish car without images
   - [ ] Should try 10 times
   - [ ] Should fallback to text post
   - [ ] Should post text to Facebook

4. **RLS test:**
   - [ ] Check that service role can read `car_images`
   - [ ] Check that service role can write `publish_logs`
   - [ ] Verify no RLS errors in logs

## Files Changed

1. **app/actions/user-cars.ts**
   - Added `createServiceClient` import
   - Added `sleep()` helper
   - Added `fetchFirstCarImageWithRetry()` helper
   - Replaced user client with service client for:
     - `car_images` queries
     - `publish_logs` queries
     - `publish_logs` inserts

**Total:** 1 file modified, 0 schema changes

## Technical Notes

- ✅ **No new dependencies**
- ✅ **No schema changes**
- ✅ **No breaking changes**
- ✅ **Service role bypasses RLS**
- ✅ **Retry handles timing issues**
- ✅ **Non-blocking** (never fails publish)
- ✅ **Detailed logging**
- ✅ **Build passes** (npm run build ✅)
