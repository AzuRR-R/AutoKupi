ARCHIVED: kept for reference; canonical doc is docs/SETUP.md.

---

# SETUP_SECRET Testing Guide

## Manual Test Steps for Setup Page Security

### Prerequisites
1. Development server is running: `npm run dev`
2. `.env.local` is configured with Supabase credentials
3. `SETUP_SECRET` is set in `.env.local` (e.g., `SETUP_SECRET=my-secret-key-123`)

---

## Test 1: Visit /setup without key → Redirect to /login

**Steps:**
1. Open browser
2. Navigate to: `http://localhost:3000/setup`
3. **Expected:** Immediately redirected to `/login`
4. **Verify:** URL shows `/login`, not `/setup`

**Why:** No `key` query parameter provided, so access is denied.

---

## Test 2: Visit /setup with wrong key → Redirect to /login

**Steps:**
1. Open browser
2. Navigate to: `http://localhost:3000/setup?key=wrong-key`
3. **Expected:** Immediately redirected to `/login`
4. **Verify:** URL shows `/login`, not `/setup`

**Why:** Provided key doesn't match `SETUP_SECRET`, so access is denied.

---

## Test 3: Visit /setup with correct key → Setup form visible

**Steps:**
1. Open browser
2. Get your `SETUP_SECRET` from `.env.local`
3. Navigate to: `http://localhost:3000/setup?key=YOUR_SETUP_SECRET`
   - Example: `http://localhost:3000/setup?key=my-secret-key-123`
4. **Expected:** Setup page loads with form
5. **Verify:** 
   - Page title: "First Time Setup"
   - Form fields visible: Email, Password, Confirm Password
   - Blue info box: "This page is only available once"
   - "Create Admin Account" button visible

**Why:** Correct key provided, access granted.

---

## Test 4: Logged-in user visiting /setup → Redirect to /admin

**Steps:**
1. Login to the application at `/login`
2. After successful login, you're at `/admin`
3. Navigate to: `http://localhost:3000/setup?key=YOUR_SETUP_SECRET`
4. **Expected:** Immediately redirected to `/admin`
5. **Verify:** URL shows `/admin`, not `/setup`

**Why:** Middleware detects authenticated user and redirects away from setup.

---

## Test 5: Create admin account via setup

**Steps:**
1. Navigate to: `http://localhost:3000/setup?key=YOUR_SETUP_SECRET`
2. Fill in the form:
   - Email: `admin@example.com`
   - Password: `password123` (8+ characters)
   - Confirm Password: `password123`
3. Click "Create Admin Account"
4. **Expected:** 
   - Loading state shows
   - Account created successfully
   - Auto-logged in
   - Redirected to `/admin` dashboard
5. **Verify:**
   - URL shows `/admin`
   - Dashboard displays with "Welcome to Admin Dashboard"
   - Logout button visible

**Why:** Valid setup with correct key creates account and logs user in.

---

## Test 6: Setup link visibility on homepage

### Test 6a: SETUP_SECRET is set
**Steps:**
1. Ensure `SETUP_SECRET` is set in `.env.local`
2. Restart dev server: `npm run dev`
3. Navigate to: `http://localhost:3000`
4. **Expected:** Setup link visible at bottom
5. **Verify:** Text shows "First time? Set up your admin account"
6. Click the link
7. **Expected:** Navigates to `/setup?key=YOUR_SETUP_SECRET`

### Test 6b: SETUP_SECRET is not set
**Steps:**
1. Remove or comment out `SETUP_SECRET` in `.env.local`
2. Restart dev server: `npm run dev`
3. Navigate to: `http://localhost:3000`
4. **Expected:** Setup link NOT visible
5. **Verify:** Only "Admin Dashboard" and "Browse Cars" buttons visible

**Why:** Setup link only shows when `SETUP_SECRET` is configured.

---

## Test 7: Disable setup after first admin

**Steps:**
1. Create first admin account (Test 5)
2. Logout from `/admin`
3. Remove `SETUP_SECRET` from `.env.local`
4. Restart dev server: `npm run dev`
5. Try to access: `http://localhost:3000/setup?key=any-key`
6. **Expected:** Redirected to `/login`
7. **Verify:** Setup page is completely disabled

**Why:** No `SETUP_SECRET` means setup is disabled.

---

## Security Verification

### ✅ What's Protected:
1. **No key** → Can't access setup
2. **Wrong key** → Can't access setup
3. **Already logged in** → Can't access setup
4. **No SETUP_SECRET env var** → Setup completely disabled
5. **Secret not exposed to client** → Server-side check only

### ✅ What Works:
1. **Correct key** → Access granted
2. **Setup link** → Only visible when enabled
3. **Account creation** → Works with valid key
4. **Auto-login** → After successful setup
5. **Disable mechanism** → Remove env var to disable

---

## Common Issues & Solutions

### Issue: "Redirected to /login immediately"
**Solution:** Check that:
- `SETUP_SECRET` is set in `.env.local`
- You're using the correct key in URL
- Dev server was restarted after changing `.env.local`

### Issue: "Setup link not visible on homepage"
**Solution:** 
- Ensure `SETUP_SECRET` is set in `.env.local`
- Restart dev server
- Clear browser cache

### Issue: "Can't create admin account"
**Solution:**
- Check Supabase credentials in `.env.local`
- Verify Supabase project is active
- Check browser console for errors

### Issue: "Setup still accessible after removing SETUP_SECRET"
**Solution:**
- Restart dev server after removing env var
- Clear browser cache
- Verify `.env.local` doesn't have `SETUP_SECRET`

---

## Production Deployment Checklist

Before deploying to production:

1. ✅ Set `SETUP_SECRET` in production environment variables
2. ✅ Access setup page and create admin account
3. ✅ **Remove `SETUP_SECRET` from production environment**
4. ✅ Verify setup page is inaccessible
5. ✅ Test login with created admin account
6. ✅ Document admin credentials securely

---

## Environment Variable Reference

```bash
# .env.local

# Required for Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx

# Setup Secret (remove after first admin created)
SETUP_SECRET=your-random-secret-here

# Generate random secret:
# openssl rand -hex 32
```

---

## Summary

The SETUP_SECRET approach provides:
- ✅ **Simple MVP-safe gating** - No complex user checks
- ✅ **Server-side security** - Key checked on server, not client
- ✅ **Easy to disable** - Just remove env var
- ✅ **No database queries** - No Supabase service role needed
- ✅ **Clear documentation** - Easy to understand and use
- ✅ **Production-ready** - Secure for deployment

All tests should pass before proceeding to Phase 2.
