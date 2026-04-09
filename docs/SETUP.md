# Setup Guide — AutoPlac / OLX2

Canonical setup documentation for the AutoPlac car listing and social publishing platform.

> **Archived originals:** `docs/archive/SETUP_INSTRUCTIONS.md`, `docs/archive/QUICK_START.md`,
> `docs/archive/FFMPEG_CONFIG.md`, `docs/archive/FACEBOOK_AUTOPOST_SETUP.md`,
> `docs/archive/ENV_CONFIG_IMPROVEMENTS.md`, `docs/archive/SETUP_SECRET_TESTING.md`

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Install Dependencies](#2-install-dependencies)
3. [Environment Variables](#3-environment-variables)
4. [Supabase Setup](#4-supabase-setup)
5. [FFmpeg Setup](#5-ffmpeg-setup)
6. [Facebook / Instagram Setup](#6-facebook--instagram-setup)
7. [First Admin Account](#7-first-admin-account)
8. [Run Development Server](#8-run-development-server)
9. [Docker (Optional)](#9-docker-optional)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | v20 LTS+ | `brew install node` or https://nodejs.org |
| npm | v10+ | Included with Node.js |
| FFmpeg | any recent | `brew install ffmpeg` |
| Supabase account | — | https://supabase.com (free tier works) |
| Meta Developer account | — | https://developers.facebook.com (Phase 4+) |

Verify:
```bash
node --version   # v20.x.x
npm --version    # 10.x.x
ffmpeg -version  # ffmpeg version ...
```

---

## 2. Install Dependencies

```bash
cd /path/to/OLX2
npm install
```

---

## 3. Environment Variables

Copy the example file and fill in real values:

```bash
cp .env.example.new .env.local
```

**Required variables:**

```bash
# ── Supabase (get from: Supabase Dashboard → Settings → API) ──────────────
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# ── Application URL ───────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000
PUBLIC_SITE_URL=http://localhost:3000   # used for Facebook post links

# ── Setup secret (for first-time admin creation — remove after setup) ─────
# Generate with: openssl rand -hex 32
SETUP_SECRET=your-random-64-char-hex-string

# ── Mock mode (simulate Meta publishing without real API credentials) ──────
MOCK_META=true
```

**Optional — Phase 4+ (Facebook / Instagram publishing):**

```bash
META_APP_ID=
META_APP_SECRET=
META_LONG_LIVED_USER_TOKEN=
META_PAGE_ID=
META_IG_BUSINESS_ACCOUNT_ID=

FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token
```

**Optional — FFmpeg path (only if FFmpeg is in a non-standard location):**

```bash
# Homebrew on Apple Silicon
FFMPEG_PATH=/opt/homebrew/bin/ffmpeg

# Homebrew on Intel Mac
FFMPEG_PATH=/usr/local/bin/ffmpeg

# Docker / Linux
FFMPEG_PATH=/usr/bin/ffmpeg
```

> ⚠️ Never commit `.env.local` to git. It is already in `.gitignore`.

See [`docs/ENV_SETUP_GUIDE.md`](ENV_SETUP_GUIDE.md) for a detailed step-by-step walkthrough.

---

## 4. Supabase Setup

Full guide: [`docs/SUPABASE_SETUP.md`](SUPABASE_SETUP.md)

Quick steps:
1. Create project at https://supabase.com
2. Copy **Project URL**, **anon key**, and **service_role key** to `.env.local`
3. Run database migrations in Supabase SQL Editor:
   ```
   db/migrations/001_initial_schema.sql
   db/migrations/002_add_user_id_to_cars.sql
   db/migrations/003_phone_verification.sql
   db/migrations/004_chat.sql
   db/migrations/005_user_presence.sql
   db/migrations/006_instagram_integration.sql
   db/migrations/007_facebook_integration.sql
   db/migrations/008_instagram_log_stages.sql
   ```
4. Create storage buckets (see [`docs/SUPABASE_STORAGE_SETUP.md`](SUPABASE_STORAGE_SETUP.md)):
   - `car-images` (public)
   - `car-videos` (public)
5. Configure Auth redirect URLs:
   - `http://localhost:3000`
   - `http://localhost:3000/reset-password`

---

## 5. FFmpeg Setup

FFmpeg is required for video reel generation.

```bash
# macOS
brew install ffmpeg

# Ubuntu / Debian
sudo apt-get install ffmpeg

# Verify
ffmpeg -version
ffmpeg -codecs | grep h264        # must show h264
ffmpeg -filters | grep drawtext   # must show drawtext
```

If FFmpeg is installed in a non-standard location, set `FFMPEG_PATH` in `.env.local` (see §3 above).

**For production / Docker:**
```dockerfile
RUN apt-get update && apt-get install -y ffmpeg
ENV FFMPEG_PATH=/usr/bin/ffmpeg
```

**For Vercel:** FFmpeg is not included in the runtime. Use an external video service or a custom Docker container (Railway / Render recommended).

---

## 6. Facebook / Instagram Setup

Full guide: [`docs/archive/FACEBOOK_AUTOPOST_SETUP.md`](archive/FACEBOOK_AUTOPOST_SETUP.md)

### Get a Facebook Page Access Token

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Create / select an app → add **Facebook Login** product
3. Tools → Graph API Explorer → select your Page
4. Generate token with permissions:
   - `pages_manage_posts`
   - `pages_read_engagement`
   - `pages_show_list`
5. Get your **Page ID** from Facebook Page settings

### Add to `.env.local`

```bash
FACEBOOK_AUTOPOST_ENABLED=true
FACEBOOK_PAGE_ID=your_page_id
FACEBOOK_PAGE_ACCESS_TOKEN=your_page_access_token
PUBLIC_SITE_URL=https://your-domain.com
```

### Instagram OAuth

Instagram uses Meta OAuth. Configure in Supabase:
- Provider: **Meta** (Instagram)
- Redirect URL: `https://<project>.supabase.co/auth/v1/callback`
- Scopes: `instagram_basic`, `instagram_content_publish`, `pages_show_list`

See [`docs/AUTHENTICATION_GUIDE.md`](AUTHENTICATION_GUIDE.md) for full auth configuration.

### Token Refresh

Facebook Page tokens expire after 60 days. To extend:
1. Graph API Explorer → generate short-lived token
2. [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/) → extend to long-lived
3. Update `FACEBOOK_PAGE_ACCESS_TOKEN` in `.env.local`

---

## 7. First Admin Account

**Option A — Via Setup Page (recommended):**
1. Ensure `SETUP_SECRET` is set in `.env.local`
2. Start the dev server: `npm run dev`
3. Visit: `http://localhost:3000/setup?key=YOUR_SETUP_SECRET`
4. Fill in email and password → submit
5. ⚠️ **Remove `SETUP_SECRET` from `.env.local` after this step**

**Option B — Via Supabase Dashboard:**
1. Authentication → Users → Add User
2. Enter email / password → Auto Confirm User ✅
3. User can now log in at `/login`

---

## 8. Run Development Server

```bash
npm run dev
```

App is available at http://localhost:3000

Expected startup output:
```
✅ Environment configuration validated successfully
ℹ️  Meta API: MOCK MODE (MOCK_META=true)
  ▲ Next.js 15
  - Local: http://localhost:3000
 ✓ Ready in ~3s
```

**Port already in use?**
```bash
lsof -ti:3000 | xargs kill -9
# or use a different port:
PORT=3001 npm run dev
```

---

## 9. Docker (Optional)

```bash
# Build and start
docker-compose build
docker-compose up

# Background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

---

## 10. Troubleshooting

| Problem | Fix |
|---------|-----|
| `Missing required environment variables` | Check `.env.local` exists and all required keys are present |
| `Environment variables contain placeholder values` | Replace placeholder values with real Supabase credentials |
| Supabase connection fails | Verify credentials; check project is active in Supabase dashboard |
| FFmpeg not found / `spawn ffmpeg ENOENT` | `brew install ffmpeg` or set `FFMPEG_PATH` |
| `relation does not exist` (DB error) | Run all migrations in Supabase SQL Editor |
| Setup page redirects to login | Users already exist; use Supabase Dashboard to create users |
| Port 3000 in use | `lsof -ti:3000 \| xargs kill -9` |
| TypeScript errors after install | `rm -rf .next && npm run dev` |
| Build cache issues | `rm -rf .next node_modules && npm install` |

For full auth troubleshooting, see [`docs/AUTHENTICATION_GUIDE.md`](AUTHENTICATION_GUIDE.md).
For Supabase storage issues, see [`docs/SUPABASE_STORAGE_SETUP.md`](SUPABASE_STORAGE_SETUP.md).
