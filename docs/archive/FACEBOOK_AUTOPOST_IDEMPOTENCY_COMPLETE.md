ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Page Autopost with Idempotency - COMPLETE

## Overview

Automatically posts EVERY newly published car listing (from any logged-in user) to Facebook Page with idempotency guard to prevent duplicate posts.

## Changes Made

### 1. lib/db/publish-logs.ts
**Added:** `fb_page_post` stage to `PublishLogStage` type

**Purpose:** Track Facebook Page autopost attempts in existing `publish_logs` table

### 2. lib/social/facebook.ts
**Modified:** Post message to include privacy-friendly contact line

**Before:**
```
🚗 Audi A4 2020
💰 25,000 KM
📍 Sarajevo

🔗 Pogledajte oglas: https://...
```

**After:**
```
🚗 Audi A4 2020
💰 25,000 KM
📍 Sarajevo

📞 Kontakt i detalji preko oglasa:
🔗 https://...
```

### 3. app/actions/user-cars.ts
**Added:** Idempotency check + publish_logs integration

**Key Changes:**
- Import `addPublishLog` and `getLatestLogForStage`
- Check if already posted before attempting (idempotency)
- Log success with FB post ID to `publish_logs`
- Log failures with error details to `publish_logs`
- Wrap in try-catch to never fail publish

## How It Works

### Flow

1. User publishes car via `/post` wizard
2. `createUserCar` creates car in DB + generates slug
3. **Check idempotency:** Query `publish_logs` for existing successful `fb_page_post`
4. **If already posted:** Skip (log message)
5. **If not posted:** Call `postCarToFacebookPage()`
6. **On success:** Log to `publish_logs` with `ok: true` and FB post ID
7. **On failure:** Log to `publish_logs` with `ok: false` and error details
8. Return success to user (regardless of FB result)

### Idempotency Guard

```typescript
const existingLog = await getLatestLogForStage(car.id, 'fb_page_post');

if (existingLog && existingLog.ok) {
  console.log('[Facebook] Already posted, skipping (idempotent)');
} else {
  // Attempt to post...
}
```

**Benefits:**
- Prevents duplicate posts if action is retried
- No new DB columns needed (uses existing `publish_logs`)
- Can manually retry failed posts by checking logs

### Logging

**Success:**
```typescript
await addPublishLog({
  car_id: car.id,
  stage: 'fb_page_post',
  ok: true,
  message: `Posted to Facebook Page: ${fbResult.postId}`,
  raw: { post_id: fbResult.postId },
});
```

**Failure:**
```typescript
await addPublishLog({
  car_id: car.id,
  stage: 'fb_page_post',
  ok: false,
  message: `Failed to post: ${fbResult.error}`,
  raw: { error: fbResult.error },
});
```

## Database

**No schema changes required!**

Uses existing `publish_logs` table:
- `car_id` - FK to cars table
- `stage` - Now includes 'fb_page_post'
- `ok` - Boolean success flag
- `message` - Human-readable message
- `raw` - JSON with post_id or error details
- `created_at` - Timestamp

## Environment Variables

Required in `.env.local`:

```bash
PUBLIC_SITE_URL=https://your-domain.com
FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token
```

## Testing

### Manual Test Steps

1. **Enable autopost:**
   ```bash
   FACEBOOK_AUTOPOST_ENABLED=true
   ```

2. **Publish a car listing:**
   - Go to `/post`
   - Fill in car details
   - Submit

3. **Check Facebook Page:**
   - Verify post appears
   - Check message format

4. **Check server logs:**
   ```
   [Facebook] Post created successfully: PAGE_ID_POST_ID
   ```

5. **Check database:**
   ```sql
   SELECT * FROM publish_logs 
   WHERE stage = 'fb_page_post' 
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

6. **Test idempotency:**
   - Try to manually trigger post again for same car
   - Should see: `[Facebook] Already posted, skipping (idempotent)`

### Test Scenarios

- [ ] **Happy path:** Car published → FB post created → logged
- [ ] **Idempotency:** Retry same car → skipped
- [ ] **Disabled:** `FACEBOOK_AUTOPOST_ENABLED=false` → skipped
- [ ] **Invalid credentials:** Wrong token → logged as failure, publish succeeds
- [ ] **Network error:** FB API down → logged as failure, publish succeeds
- [ ] **Multiple users:** Different users can all post → all work

## Privacy & Security

✅ **No user data exposed in FB post:**
- No email addresses
- No phone numbers
- Only link to listing page

✅ **Server-side only:**
- Access token never exposed to client
- All FB API calls from server

✅ **Non-blocking:**
- Publish never fails due to FB errors
- User always sees success page

## Monitoring

### Check Logs

**Server logs:**
```bash
grep "\[Facebook\]" logs/server.log
```

**Database query:**
```sql
-- Recent FB posts
SELECT 
  pl.created_at,
  pl.ok,
  pl.message,
  c.make,
  c.model,
  c.public_slug
FROM publish_logs pl
JOIN cars c ON c.id = pl.car_id
WHERE pl.stage = 'fb_page_post'
ORDER BY pl.created_at DESC
LIMIT 20;

-- Success rate
SELECT 
  ok,
  COUNT(*) as count
FROM publish_logs
WHERE stage = 'fb_page_post'
GROUP BY ok;
```

## Troubleshooting

### Post not appearing

1. Check `FACEBOOK_AUTOPOST_ENABLED=true`
2. Check server logs for errors
3. Query `publish_logs` for failure details
4. Verify FB token is valid
5. Check FB Page permissions

### Duplicate posts

- Should not happen due to idempotency guard
- If it does, check `publish_logs` for multiple entries
- May indicate race condition (very rare)

### Failed posts

1. Query `publish_logs` for error details:
   ```sql
   SELECT * FROM publish_logs 
   WHERE stage = 'fb_page_post' AND ok = false
   ORDER BY created_at DESC;
   ```

2. Check `raw` column for error details
3. Common errors:
   - Expired token
   - Invalid Page ID
   - Rate limit exceeded
   - Network timeout

## Future Enhancements

- [ ] Retry failed posts automatically
- [ ] Admin UI to view FB post status
- [ ] Post with photo (cover image)
- [ ] Job queue for async posting
- [ ] Instagram autopost integration
- [ ] Scheduled posts

## Files Changed

1. `lib/db/publish-logs.ts` - Added `fb_page_post` stage
2. `lib/social/facebook.ts` - Improved message format
3. `app/actions/user-cars.ts` - Added idempotency + logging

**Total:** 3 files modified, 0 files created, 0 schema changes

## Build Status

✅ `npm run build` - PASSED
