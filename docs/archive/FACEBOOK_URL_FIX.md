ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Facebook Autopost - URL Validation Fix

## Issue

Facebook Graph API returned error:
- Code: 1500
- Subcode: 1611248
- Message: "Invalid URL"

The `link` parameter sent to Facebook was malformed.

## Root Cause

URL was built without proper validation:
- Missing protocol (http:// or https://)
- Trailing slashes not removed
- No URL validation before sending to API

## Solution

Implemented safe URL building with validation in `lib/social/facebook.ts`:

### 1. Build Base URL Safely

```typescript
let baseUrl = process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// Ensure base starts with http:// or https://
if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
  baseUrl = `https://${baseUrl}`;
}

// Remove trailing slashes
baseUrl = baseUrl.replace(/\/+$/, '');
```

### 2. Build Path

```typescript
const path = `/cars/${car.slug}`;
```

### 3. Combine and Validate

```typescript
const finalUrl = `${baseUrl}${path}`;

// Validate URL
try {
  new URL(finalUrl);
  console.log('[Facebook] Posting link:', finalUrl);
} catch (urlError) {
  console.error('[Facebook] Invalid URL:', finalUrl, urlError);
  return { success: false, error: 'Invalid URL format' };
}
```

## Changes Made

### lib/social/facebook.ts

**Before:**
```typescript
const siteUrl = process.env.PUBLIC_SITE_URL || 'http://localhost:3000';
const message = `...${siteUrl}/cars/${car.slug}`;
const body = new URLSearchParams({
  message,
  link: `${siteUrl}/cars/${car.slug}`,
  access_token: accessToken,
});
```

**After:**
```typescript
// Build absolute URL safely
let baseUrl = process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// Ensure protocol
if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
  baseUrl = `https://${baseUrl}`;
}

// Remove trailing slashes
baseUrl = baseUrl.replace(/\/+$/, '');

// Build path
const path = `/cars/${car.slug}`;

// Final URL
const finalUrl = `${baseUrl}${path}`;

// Validate
try {
  new URL(finalUrl);
  console.log('[Facebook] Posting link:', finalUrl);
} catch (urlError) {
  console.error('[Facebook] Invalid URL:', finalUrl, urlError);
  return { success: false, error: 'Invalid URL format' };
}

// Use finalUrl in message and link
const message = `...${finalUrl}`;
const body = new URLSearchParams({
  message,
  link: finalUrl,
  access_token: accessToken,
});
```

## Benefits

1. **Protocol handling:** Automatically adds https:// if missing
2. **Trailing slash removal:** Prevents double slashes
3. **Validation:** Catches invalid URLs before API call
4. **Logging:** Prints final URL for debugging
5. **Non-blocking:** Invalid URL returns error but doesn't crash
6. **Fallback:** Uses NEXT_PUBLIC_APP_URL if PUBLIC_SITE_URL not set

## Environment Variables

Recommended setup in `.env.local`:

```bash
# Primary (preferred)
PUBLIC_SITE_URL=https://your-domain.com

# Fallback
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

**Examples:**
- ✅ `https://autopost.ba` → `https://autopost.ba/cars/audi-a4-2020-abc`
- ✅ `http://localhost:3000` → `http://localhost:3000/cars/audi-a4-2020-abc`
- ✅ `autopost.ba` → `https://autopost.ba/cars/audi-a4-2020-abc` (adds https://)
- ✅ `https://autopost.ba/` → `https://autopost.ba/cars/audi-a4-2020-abc` (removes trailing slash)

## Testing

### Check Server Logs

After publishing a car, check logs for:

```
[Facebook] Posting link: https://your-domain.com/cars/audi-a4-2020-abc123
[Facebook] Post created successfully: PAGE_ID_POST_ID
```

### If URL is Invalid

```
[Facebook] Invalid URL: invalid-url [Error details]
```

The publish will still succeed, but Facebook post will be skipped.

## Files Changed

1. `lib/social/facebook.ts` - Added safe URL building and validation

**Total:** 1 file modified
