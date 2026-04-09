ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Phone Verification for Publish Flow — COMPLETE

## Overview

Mandatory phone verification before publishing a car listing.
- ✅ Create draft + upload images: **no phone required**
- ✅ Publish: **requires verified phone**

---

## New Flow

```
User fills wizard (Steps 1-4)
  ↓
[Publish button clicked]
  ↓
createUserCar()  →  status='draft'  (not visible in marketplace)
  ↓
uploadUserCarImages()  →  images uploaded
  ↓
publishUserCar()
  ├── phone_verified_at exists?  YES → status='published' + FB autopost → redirect /post/success
  └── NO → show PhoneVerifyModal
              ↓
         User enters phone → send code (SMS via Twilio)
              ↓
         User enters 6-digit code → verify
              ↓
         profiles.phone_verified_at set
              ↓
         Auto-retry publishUserCar()  →  status='published' + FB autopost → redirect /post/success
```

---

## Files Created

### 1. `db/migrations/003_phone_verification.sql`
SQL migration for:
- `public.profiles` table (id FK auth.users, phone, phone_verified_at, timestamps)
- `public.phone_verifications` table (user_id, phone, code_hash, expires_at, verified_at, created_at)
- RLS policies for both tables

**Run this in Supabase SQL Editor before deploying!**

### 2. `app/api/phone/send/route.ts`
POST `/api/phone/send` — Send SMS verification code

- Validates phone format
- Authenticates user via session cookie
- Generates cryptographically random 6-digit code
- SHA256 hashes the code (never stores plain)
- Deletes previous pending verifications
- Inserts new verification record
- Sends SMS via Twilio REST API (no SDK)
- Dev mode: returns `devCode` if Twilio not configured

### 3. `app/api/phone/verify/route.ts`
POST `/api/phone/verify` — Verify SMS code

- Validates inputs
- Authenticates user via session cookie
- SHA256 hashes provided code
- Finds matching pending verification (not expired, not verified)
- Marks verification as verified
- Upserts `profiles.phone + phone_verified_at`

### 4. `app/actions/publish.ts`
Server action `publishUserCar(carId)`:

- Auth check
- Ownership check
- Phone verification check (`profiles.phone_verified_at`)
- If not verified: `return { success: false, error: 'PHONE_NOT_VERIFIED' }`
- If verified: `cars.status = 'published'`
- Facebook autopost (non-blocking, idempotent via `publish_logs`)

### 5. `components/post/phone-verify-modal.tsx`
UI modal with 2 steps:
1. Phone input → "Pošalji kod"
2. 6-digit code input → "Verifikuj"

Features:
- Step indicator
- Dev mode code hint
- Resend code button
- Loading states
- Error messages
- Auto-retry publish after verification

---

## Files Modified

### 6. `app/actions/user-cars.ts`
- `createUserCar()`: `status: 'ready'` → `status: 'draft'`
- `uploadUserCarImages()`: Removed Facebook autopost (moved to `publishUserCar()`)
- Removed unused imports: `postCarToFacebookPage`, `addPublishLog`, `getLatestLogForStage`, `createServiceClient`, `sleep`, `fetchFirstCarImageWithRetry`

### 7. `app/post/page.tsx`
- Added `PhoneVerifyModal` import
- Added `publishUserCar` import
- Added `pendingCarIdRef` to track car between create and publish
- Added `showPhoneModal` state
- Split publish into: `handlePublish()` (create+upload) and `doPublish()` (publish)
- `doPublish()` handles `PHONE_NOT_VERIFIED` → shows modal
- `handlePhoneVerified()` retries `doPublish()` after verification
- `handleModalClose()` closes modal without losing draft car

---

## Environment Variables Required

Add to `.env.local`:

```bash
# Twilio SMS (required for production)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+387xxxxxxxx

# Site URL (for redirects)
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

**Dev mode:** If Twilio vars are missing, API returns `devCode` in response (visible in modal UI).

---

## Database Setup

Run in Supabase SQL Editor:

```sql
-- Copy contents of db/migrations/003_phone_verification.sql
```

Or run via CLI:
```bash
supabase db push
```

---

## Security Notes

- ✅ Plain code never stored in DB (SHA256 hash only)
- ✅ Plain code never logged
- ✅ Twilio credentials never logged
- ✅ Code expires in 10 minutes
- ✅ Previous pending codes deleted on new send
- ✅ Service role client used for all DB writes (bypasses RLS)
- ✅ User session verified before any operation
- ✅ Ownership check before publish

---

## Status Values

| Status | Visible in Marketplace | Description |
|--------|----------------------|-------------|
| `draft` | ❌ No | Car created, images uploading |
| `published` | ✅ Yes | Phone verified, published |
| `ready` | ✅ Yes | Legacy status (still shown) |

---

## Testing

### Dev Mode (no Twilio):
1. Go to `/post`
2. Fill wizard steps 1-4
3. Click "Publish Listing"
4. Phone modal appears
5. Enter any phone number
6. Click "Pošalji kod"
7. Yellow box shows dev code
8. Enter the code
9. Click "Verifikuj"
10. Auto-redirects to `/post/success`

### Production (with Twilio):
1. Same flow but real SMS sent
2. No dev code shown

### Verify in DB:
```sql
-- Check profiles
SELECT id, phone, phone_verified_at FROM profiles;

-- Check verifications
SELECT user_id, phone, verified_at, expires_at FROM phone_verifications ORDER BY created_at DESC;

-- Check published cars
SELECT id, status, make, model FROM cars WHERE status = 'published';
```

---

## Forgot Password (already working)

The existing implementation is correct:
- `ForgotPasswordForm`: calls `resetPasswordForEmail` with `redirectTo: ${window.location.origin}/reset-password`
- `ResetPasswordForm`: checks session, calls `updateUser({ password })`, redirects to `/login`
- Both pages exist and work correctly

No changes needed.
