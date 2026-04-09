ARCHIVED: kept for reference; canonical doc is docs/SETUP.md.

---

# Facebook Page Autopost - Setup Guide

## Overview

Automatically posts new car listings to your Facebook Page after they are published on the website.

## Features

- ✅ Server-side only (no client exposure of tokens)
- ✅ Posts to Facebook Page (not personal profile)
- ✅ OLX-style message in Bosnian
- ✅ Includes car details and link
- ✅ Feature flag to enable/disable
- ✅ Non-blocking (doesn't fail publish if FB fails)
- ✅ Logs FB post ID server-side (no DB write)

## Implementation

### Files Changed

1. **lib/social/facebook.ts** (NEW)
   - Facebook Graph API helper
   - Posts car listing to Page feed
   - Handles errors gracefully

2. **app/actions/user-cars.ts** (MODIFIED)
   - Added Facebook autopost after car creation
   - Non-blocking: publish succeeds even if FB fails
   - Logs FB post ID server-side (no DB write)

3. **.env.example** (NEW)
   - Added Facebook configuration variables

## Setup Instructions

### Step 1: Get Facebook Page Access Token

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Create an app (or use existing)
3. Add "Facebook Login" product
4. Go to Tools → Graph API Explorer
5. Select your Page from dropdown
6. Generate token with permissions:
   - `pages_manage_posts`
   - `pages_read_engagement`
   - `pages_show_list`
7. Get Page ID from your Facebook Page settings

### Step 2: Add Environment Variables

Add to your `.env.local` file:

```bash
# Public Site URL
PUBLIC_SITE_URL=https://your-domain.com

# Facebook Autopost
FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id_here
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token_here
```

**Important:** Never commit `.env.local` to git!

### Step 3: Test

1. Enable autopost: `FACEBOOK_AUTOPOST_ENABLED=true`
2. Publish a test car listing
3. Check your Facebook Page for the post
4. Check server logs for `[Facebook]` messages

## Post Format

Example post on Facebook:

```
🚗 Audi A4 2020
🛣️ 150,000 km
💰 25,000 KM
📍 Sarajevo

🔗 Pogledajte oglas: https://your-site.com/cars/audi-a4-2020-abc123
```

## How It Works

### Flow

1. User publishes car listing via `/post` wizard
2. `createUserCar` action creates car in database
3. Generates slug for the car
4. Calls `postCarToFacebookPage()` with car data
5. Facebook helper posts to Page feed via Graph API
6. Logs FB post ID server-side (no DB write)
7. Returns success to user (even if FB fails)

### Error Handling

- If `FACEBOOK_AUTOPOST_ENABLED=false` → skips silently
- If missing credentials → logs error, continues
- If Graph API fails → logs error, continues
- User always sees success page

### Logging

Check server logs for:
- `[Facebook] Autopost disabled, skipping`
- `[Facebook] Post created successfully: {post_id}`
- `[Facebook] API error: {error}`
- `[Facebook] Unexpected error: {error}`

## Troubleshooting

### Post not appearing on Facebook

1. Check `FACEBOOK_AUTOPOST_ENABLED=true`
2. Verify Page ID and Access Token are correct
3. Check token permissions (pages_manage_posts)
4. Check server logs for errors
5. Test token in Graph API Explorer

### Token expired

Facebook Page tokens can expire. To get long-lived token:

1. Go to Graph API Explorer
2. Generate short-lived token
3. Use [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/)
4. Extend token to long-lived (60 days)
5. For permanent token, convert to Page token

### Rate limits

Facebook has rate limits. If posting many cars:
- Consider adding delay between posts
- Or implement job queue (future enhancement)

## Future Enhancements

- [ ] Post with photo (use cover image)
- [ ] Job queue for async posting
- [ ] Retry logic for failed posts
- [ ] Admin UI to view FB post status
- [ ] Support for Instagram autopost
- [ ] Scheduled posts

## Security Notes

- ✅ Access token stored server-side only
- ✅ Never exposed to client/browser
- ✅ Not included in API responses
- ✅ Use environment variables
- ⚠️ Rotate tokens periodically
- ⚠️ Use long-lived tokens in production

## API Reference

### Facebook Graph API

**Endpoint:** `POST /{PAGE_ID}/feed`

**Parameters:**
- `message` (string): Post text
- `link` (string): URL to share
- `access_token` (string): Page access token

**Response:**
```json
{
  "id": "PAGE_ID_POST_ID"
}
```

**Documentation:** https://developers.facebook.com/docs/graph-api/reference/page/feed

## Support

For issues:
1. Check server logs
2. Verify env variables
3. Test token in Graph API Explorer
4. Check Facebook Page permissions
