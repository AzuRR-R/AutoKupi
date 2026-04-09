ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Autopost - DB Constraint Fix

## Issue

Database `publish_logs` table has a CHECK constraint that only allows these stage values:
- `video_generate`
- `ig_upload`
- `ig_publish`
- `fb_upload`
- `fb_publish`

Initial implementation used `fb_page_post` which violated this constraint.

## Solution

Replaced all occurrences of `fb_page_post` with `fb_publish` to comply with existing DB constraint.

## Files Changed

### 1. lib/db/publish-logs.ts
**Removed:** `fb_page_post` from `PublishLogStage` type

**Before:**
```typescript
export type PublishLogStage = 
  | 'video_generate' 
  | 'ig_upload' 
  | 'ig_publish' 
  | 'fb_upload' 
  | 'fb_publish'
  | 'fb_page_post'; // REMOVED
```

**After:**
```typescript
export type PublishLogStage = 
  | 'video_generate' 
  | 'ig_upload' 
  | 'ig_publish' 
  | 'fb_upload' 
  | 'fb_publish';
```

### 2. app/actions/user-cars.ts
**Replaced:** All `fb_page_post` with `fb_publish`

**Changes:**
- Idempotency check: `getLatestLogForStage(car.id, 'fb_publish')`
- Success log: `stage: 'fb_publish'`
- Failure log: `stage: 'fb_publish'`
- Exception log: `stage: 'fb_publish'`

## Impact

- ✅ No schema changes required
- ✅ Uses existing DB constraint
- ✅ Idempotency still works (checks for `fb_publish` stage)
- ✅ All logging uses valid stage value

## Note

The `fb_publish` stage is now used for Facebook Page autopost. This is semantically correct as we are "publishing" to Facebook.

## Database Query

To check Facebook autopost logs:

```sql
SELECT * FROM publish_logs 
WHERE stage = 'fb_publish' 
ORDER BY created_at DESC;
```

## Files Modified

1. `lib/db/publish-logs.ts` - Removed `fb_page_post` from type
2. `app/actions/user-cars.ts` - Replaced all `fb_page_post` with `fb_publish`

**Total:** 2 files modified
