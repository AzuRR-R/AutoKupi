# AutoPost MVP - Car Listing Auto-Publisher

A production-ready MVP web app for creating car listings and auto-publishing video Reels to Instagram and Facebook.

## Prerequisites

**IMPORTANT: Node.js is required but not currently installed on your system.**

### Install Node.js (macOS)

Choose one of these methods:

#### Option 1: Using Homebrew (Recommended)
```bash
# Install Homebrew if not installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Verify installation
node --version
npm --version
```

#### Option 2: Using Official Installer
1. Download from https://nodejs.org/ (LTS version recommended)
2. Run the installer
3. Verify: `node --version && npm --version`

#### Option 3: Using NVM (Node Version Manager)
```bash
# Install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Restart terminal, then:
nvm install --lts
nvm use --lts
```

### Other Prerequisites
- **FFmpeg** (for video generation)
- **Supabase Account** (free tier works)
- **Meta Developer Account** (for Facebook/Instagram API)

## Quick Start (After Node.js Installation)

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment Variables

⚠️ **CRITICAL**: Do NOT use placeholder values! The app will not work with `your-project.supabase.co` or `your-anon-key`.

```bash
cp .env.example.new .env.local
```

**Get Real Credentials:**

1. **Create Supabase Project**: [https://supabase.com](https://supabase.com)
2. **Get Credentials**: Dashboard → Settings → API
3. **Update `.env.local`** with REAL values:

```bash
# REQUIRED - Replace with your actual Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Your dev server URL (update port if different)
NEXT_PUBLIC_APP_URL=http://localhost:3001

# Generate random secret: openssl rand -hex 32
SETUP_SECRET=your-random-64-char-hex-string

# Keep for Phase 1-3
MOCK_META=true
```

📖 **Detailed Setup Guide**: See [docs/ENV_SETUP_GUIDE.md](docs/ENV_SETUP_GUIDE.md) for step-by-step instructions.

**Important Notes:**
- ⚠️ Placeholder values like `your-project` or `xxx` will cause errors
- ⚠️ Remove `SETUP_SECRET` after creating first admin
- ⚠️ Never commit `.env.local` to git

### 3. Setup Supabase
Follow instructions in `docs/SUPABASE_SETUP.md`

### 4. Run Database Migrations
```bash
# Run SQL migrations in Supabase SQL Editor
# See db/migrations/001_initial_schema.sql
```

### 5. Install FFmpeg
```bash
# macOS
brew install ffmpeg

# Verify
ffmpeg -version
```

### 6. Create First Admin Account

**Option A: Via Setup Page (Recommended)**
1. Make sure `SETUP_SECRET` is set in `.env.local`
2. Visit: `http://localhost:3000/setup?key=YOUR_SETUP_SECRET`
3. Create your admin account
4. **Important:** Remove `SETUP_SECRET` from `.env.local` after setup

**Option B: Via Supabase Dashboard**
1. Go to Authentication → Users
2. Click "Add User"
3. Enter email and password
4. User can now login at `/login`

### 7. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
autopost-mvp/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Auth routes
│   │   └── login/
│   ├── admin/             # Protected admin routes
│   │   ├── cars/
│   │   └── settings/
│   ├── cars/              # Public car pages
│   └── api/               # API routes
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── auth/             # Auth components
│   ├── cars/             # Car-related components
│   └── admin/            # Admin components
├── lib/                   # Core business logic
│   ├── supabase/         # Supabase clients
│   ├── auth/             # Auth helpers
│   ├── db/               # Database operations
│   ├── storage/          # File storage
│   ├── video/            # Video generation
│   ├── meta/             # Meta Graph API
│   ├── validations/      # Zod schemas
│   └── utils/            # Utilities
├── types/                 # TypeScript types
├── db/                    # Database migrations
├── docs/                  # Documentation
├── scripts/               # Setup scripts
└── public/               # Static assets
```

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Database**: Supabase (Postgres)
- **Auth**: Supabase Auth
- **Storage**: Supabase Storage
- **Video**: FFmpeg
- **Social**: Meta Graph API
- **Validation**: Zod

## Features

### Admin Features
- ✅ Secure admin login
- ✅ Create/edit car listings
- ✅ Multi-image upload with ordering
- ✅ Auto-generate vertical video (1080x1920)
- ✅ One-click publish to Instagram Reels + Facebook Page
- ✅ Dashboard with filters and search
- ✅ Publish logs and retry functionality
- ✅ Settings and connection testing

### Public Features
- ✅ Browse car listings
- ✅ View car details with image gallery
- ✅ Contact information
- ✅ Responsive design

## Documentation

- 📖 **[docs/index.md](docs/index.md)** — Master documentation index (start here)
- 🚀 **[docs/SETUP.md](docs/SETUP.md)** — Complete setup guide (Node.js, env vars, Supabase, FFmpeg, Facebook, first admin)
- ⚙️ **[docs/OPERATIONS.md](docs/OPERATIONS.md)** — Cron jobs, health check, API reference, troubleshooting
- 📋 **[docs/TODO.md](docs/TODO.md)** — Open tasks and future enhancements
- 📝 **[docs/CHANGELOG.md](docs/CHANGELOG.md)** — Full feature and phase history

### Reference Guides
- [Supabase Setup](docs/SUPABASE_SETUP.md) — Database, Auth, migrations
- [Supabase Storage Setup](docs/SUPABASE_STORAGE_SETUP.md) — Storage buckets and policies
- [Video Storage Setup](docs/VIDEO_STORAGE_SETUP.md) — car-videos bucket setup
- [Authentication Guide](docs/AUTHENTICATION_GUIDE.md) — Auth flows, password reset, protected routes
- [Environment Variables Guide](docs/ENV_SETUP_GUIDE.md) — Step-by-step `.env.local` configuration

## Development

### Environment Variables
See `.env.example` for all required variables.

### Mock Mode
For local development without Meta API credentials:
```bash
MOCK_META=true npm run dev
```

### Database Migrations
```bash
# Apply migrations in Supabase SQL Editor
# Files in db/migrations/
```

### Test Meta Connection
```bash
npm run test-meta
```

## Deployment

See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed instructions.

Quick deploy to Vercel:
```bash
npm install -g vercel
vercel
```

## Troubleshooting

### FFmpeg Issues
```bash
# Check FFmpeg installation
ffmpeg -version

# macOS install
brew install ffmpeg

# Linux (Ubuntu/Debian)
sudo apt-get install ffmpeg
```

### Supabase Connection
- Verify credentials in `.env.local`
- Check Supabase project status
- Ensure RLS policies are set correctly

### Meta API Issues
- Verify app permissions
- Check token expiration
- Ensure Page and IG account are linked
- See [META_SETUP.md](docs/META_SETUP.md)

## License

MIT

## Support

For issues and questions, see documentation in `/docs` folder.
