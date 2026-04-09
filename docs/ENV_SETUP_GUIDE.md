# Environment Variables Setup Guide

## Overview

This guide explains how to properly configure your `.env.local` file for AutoPost MVP.

---

## Quick Setup Checklist

- [ ] Create Supabase project
- [ ] Get Supabase credentials
- [ ] Update `.env.local` with real values
- [ ] Generate SETUP_SECRET
- [ ] Set correct APP_URL for your dev port
- [ ] Restart dev server
- [ ] Verify configuration

---

## Step 1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Name**: `autopost-mvp` (or your choice)
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose closest to you
   - **Pricing Plan**: Free tier is fine for MVP
5. Click "Create new project"
6. Wait 2-3 minutes for project to be ready

---

## Step 2: Get Supabase Credentials

### Finding Your Credentials

1. In your Supabase project dashboard
2. Click **Settings** (gear icon in sidebar)
3. Click **API** in the settings menu

### Copy These Values:

#### Project URL
- **Label**: "Project URL"
- **Example**: `https://abcdefghijklmnop.supabase.co`
- **Copy the full URL**

#### API Keys

**anon/public key:**
- **Label**: "Project API keys" → "anon" → "public"
- **Starts with**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
- **Length**: Very long (300+ characters)
- **Use for**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**service_role key:**
- **Label**: "Project API keys" → "service_role" → "secret"
- **Starts with**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
- **Length**: Very long (300+ characters)
- **⚠️ KEEP SECRET**: Never commit to git or expose to client
- **Use for**: `SUPABASE_SERVICE_ROLE_KEY`

---

## Step 3: Update .env.local

### Create the file (if it doesn't exist):

```bash
cp .env.example.new .env.local
```

### Edit .env.local with your values:

```bash
# ============================================
# REQUIRED - Phase 1/2 (Authentication + Cars)
# ============================================

# Supabase Configuration
# Get these from: Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4eHh4eHh4eHh4eHh4eHgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyMDE1NTc2MDAwfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4eHh4eHh4eHh4eHh4eHgiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjIwMTU1NzYwMDB9.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Application URL
# Update port if your dev server runs on different port
NEXT_PUBLIC_APP_URL=http://localhost:3001

# Setup Secret (for first-time admin creation)
# Generate with: openssl rand -hex 32
# REMOVE THIS after creating your first admin!
SETUP_SECRET=your-random-secret-here-replace-me

# ============================================
# OPTIONAL - Phase 4 (Meta API Publishing)
# ============================================

# Meta Graph API (leave empty for now, use MOCK_META=true)
META_APP_ID=
META_APP_SECRET=
META_LONG_LIVED_USER_TOKEN=
META_PAGE_ID=
META_IG_BUSINESS_ACCOUNT_ID=

# Mock Mode (set to true to simulate publishing without real Meta API)
MOCK_META=true
```

---

## Step 4: Generate SETUP_SECRET

### Option A: Using OpenSSL (Recommended)

```bash
openssl rand -hex 32
```

**Output example:**
```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2
```

Copy this value and paste it as your `SETUP_SECRET` in `.env.local`

### Option B: Using Node.js

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Option C: Online Generator

Visit: [https://www.random.org/strings/](https://www.random.org/strings/)
- Generate 1 string
- Length: 64 characters
- Character set: Hexadecimal

---

## Step 5: Verify Your Configuration

### Check for Common Mistakes:

❌ **WRONG** - Placeholder values:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

✅ **CORRECT** - Real values:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3M...
```

### Validation Checklist:

- [ ] `NEXT_PUBLIC_SUPABASE_URL` starts with `https://` and ends with `.supabase.co`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` starts with `eyJ` and is 300+ characters
- [ ] `SUPABASE_SERVICE_ROLE_KEY` starts with `eyJ` and is 300+ characters
- [ ] `NEXT_PUBLIC_APP_URL` matches your dev server port (default: 3001)
- [ ] `SETUP_SECRET` is a random 64-character hex string
- [ ] No placeholder text like "your-", "xxx", or "example"

---

## Step 6: Start Development Server

```bash
npm run dev
```

### Expected Output:

```
✅ Environment configuration validated successfully
ℹ️  Meta API: MOCK MODE (MOCK_META=true)
ℹ️  Setup page: ENABLED (SETUP_SECRET is set)
   Access at: /setup?key=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6...
   ⚠️  Remember to remove SETUP_SECRET after creating first admin!

  ▲ Next.js 14.2.18
  - Local:        http://localhost:3001
  - Environments: .env.local

 ✓ Ready in 2.3s
```

### If You See Errors:

#### Error: "Missing required environment variables"

**Cause**: One or more required variables are not set

**Fix**:
1. Check `.env.local` exists
2. Verify all required variables are present
3. Restart dev server

#### Error: "Environment variables contain placeholder values"

**Cause**: You're using placeholder values like "your-project" or "xxx"

**Fix**:
1. Replace with real Supabase credentials
2. See Step 2 for how to get them
3. Restart dev server

#### Error: "Cannot find module '@/lib/config'"

**Cause**: TypeScript cache issue

**Fix**:
```bash
rm -rf .next
npm run dev
```

---

## Step 7: Create First Admin Account

### Access Setup Page:

1. Copy your `SETUP_SECRET` from `.env.local`
2. Visit: `http://localhost:3001/setup?key=YOUR_SETUP_SECRET`
3. Fill in the form:
   - **Email**: Your admin email
   - **Password**: At least 8 characters
   - **Confirm Password**: Same as password
4. Click "Create Admin Account"
5. You'll be auto-logged in and redirected to `/admin`

### After Creating Admin:

**IMPORTANT**: Remove `SETUP_SECRET` from `.env.local`

```bash
# Comment out or delete this line:
# SETUP_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6...
```

Restart dev server. Setup page will now be disabled.

---

## Common Issues & Solutions

### Issue: "Invalid login credentials"

**Possible Causes:**
1. Wrong Supabase credentials in `.env.local`
2. Supabase project not active
3. Email not confirmed (check Supabase dashboard)

**Fix:**
1. Verify credentials in Supabase dashboard
2. Check project status
3. Confirm email in Supabase Auth → Users

### Issue: "Setup page redirects to login"

**Possible Causes:**
1. `SETUP_SECRET` not set
2. Wrong key in URL
3. Already logged in

**Fix:**
1. Check `SETUP_SECRET` is in `.env.local`
2. Verify URL: `/setup?key=YOUR_EXACT_SECRET`
3. Logout first if already logged in

### Issue: "Supabase client errors"

**Possible Causes:**
1. Invalid API keys
2. Project URL wrong
3. Network issues

**Fix:**
1. Re-copy keys from Supabase dashboard
2. Verify URL format: `https://xxx.supabase.co`
3. Check internet connection

---

## Environment Variables Reference

### Required Variables

| Variable | Description | Example | Where to Get |
|----------|-------------|---------|--------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://xxx.supabase.co` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public API key | `eyJhbGc...` (300+ chars) | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret API key | `eyJhbGc...` (300+ chars) | Supabase → Settings → API |
| `NEXT_PUBLIC_APP_URL` | Your app URL | `http://localhost:3001` | Your dev server port |
| `SETUP_SECRET` | Setup page key | Random 64-char hex | `openssl rand -hex 32` |

### Optional Variables (Phase 4)

| Variable | Description | When Needed |
|----------|-------------|-------------|
| `META_APP_ID` | Facebook App ID | Phase 4: Meta publishing |
| `META_APP_SECRET` | Facebook App Secret | Phase 4: Meta publishing |
| `META_LONG_LIVED_USER_TOKEN` | Meta user token | Phase 4: Meta publishing |
| `META_PAGE_ID` | Facebook Page ID | Phase 4: Meta publishing |
| `META_IG_BUSINESS_ACCOUNT_ID` | Instagram Business ID | Phase 4: Meta publishing |
| `MOCK_META` | Mock publishing mode | Set to `true` for Phase 1-3 |

---

## Security Best Practices

### ✅ DO:
- Keep `.env.local` in `.gitignore`
- Use strong random values for `SETUP_SECRET`
- Remove `SETUP_SECRET` after first admin created
- Never commit API keys to git
- Use different credentials for production

### ❌ DON'T:
- Share your `.env.local` file
- Commit `.env.local` to version control
- Use placeholder values in production
- Expose `SUPABASE_SERVICE_ROLE_KEY` to client
- Reuse the same `SETUP_SECRET` across projects

---

## Next Steps

After configuration is complete:

1. ✅ Verify dev server starts without errors
2. ✅ Create first admin account via `/setup`
3. ✅ Remove `SETUP_SECRET` from `.env.local`
4. ✅ Test login/logout functionality
5. ✅ Proceed to Phase 2: Car CRUD implementation

---

## Need Help?

- **Supabase Issues**: Check [Supabase Documentation](https://supabase.com/docs)
- **Environment Errors**: See error messages in terminal
- **Setup Problems**: Review `SETUP_SECRET_TESTING.md`
- **General Questions**: See `README.md` and `docs/AUTHENTICATION_GUIDE.md`
