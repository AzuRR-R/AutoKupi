ARCHIVED: kept for reference; canonical doc is docs/SETUP.md.

---

# AutoPost MVP - Complete Setup Instructions

## ⚠️ IMPORTANT: Node.js Required

**Node.js is currently NOT installed on your system.** You must install it before proceeding.

## Step 1: Install Node.js

Choose one of these methods:

### Option A: Homebrew (Recommended for macOS)

```bash
# Install Homebrew if not installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Verify installation
node --version  # Should show v20.x.x or higher
npm --version   # Should show v10.x.x or higher
```

### Option B: Official Installer

1. Visit https://nodejs.org/
2. Download the LTS version (recommended)
3. Run the installer
4. Verify: `node --version && npm --version`

### Option C: NVM (Node Version Manager)

```bash
# Install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Restart terminal, then:
nvm install --lts
nvm use --lts
```

## Step 2: Install Project Dependencies

After Node.js is installed:

```bash
cd /Users/azurfaic/Desktop/OLX2
npm install
```

This will install:
- Next.js 14
- React 18
- Supabase client libraries
- TailwindCSS
- TypeScript
- Zod for validation
- fluent-ffmpeg for video generation

## Step 3: Install FFmpeg

FFmpeg is required for video generation.

### macOS:
```bash
brew install ffmpeg

# Verify
ffmpeg -version
```

### Linux (Ubuntu/Debian):
```bash
sudo apt-get update
sudo apt-get install ffmpeg

# Verify
ffmpeg -version
```

## Step 4: Setup Supabase

Follow the detailed guide in `docs/SUPABASE_SETUP.md`:

1. Create Supabase project
2. Get API credentials
3. Run database migrations
4. Setup storage buckets
5. Configure authentication
6. Create admin user

**Quick checklist:**
- [ ] Supabase project created
- [ ] API keys copied to `.env.local`
- [ ] Database migration run successfully
- [ ] `car-images` bucket created (public)
- [ ] `car-videos` bucket created (public)
- [ ] Storage policies configured
- [ ] Admin user created

## Step 5: Configure Environment Variables

```bash
# Copy example env file
cp .env.example .env.local

# Edit .env.local with your credentials
nano .env.local  # or use your preferred editor
```

Required variables:
```bash
# Supabase (from Step 4)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
MOCK_META=true  # Set to true for local development without Meta API

# Meta Graph API (optional for Phase 1, required for Phase 4)
META_APP_ID=
META_APP_SECRET=
META_LONG_LIVED_USER_TOKEN=
META_PAGE_ID=
META_IG_BUSINESS_ACCOUNT_ID=
```

## Step 6: Run Development Server

```bash
npm run dev
```

The application will start at: http://localhost:3000

## Step 7: Test the Application

### Test Home Page
1. Open http://localhost:3000
2. You should see the AutoPost MVP landing page

### Test Login
1. Go to http://localhost:3000/login
2. Enter your admin credentials (created in Supabase)
3. Click "Sign In"
4. You should be redirected to http://localhost:3000/admin

### Test Admin Dashboard
1. After login, you should see the admin dashboard
2. Navigation should show: Dashboard, New Car, Settings
3. Stats cards should show 0 for all counts (no data yet)

## Phase 1 Complete! ✅

You have successfully completed Phase 1:
- ✅ Next.js project scaffolded
- ✅ TailwindCSS configured
- ✅ Supabase authentication working
- ✅ Protected admin routes
- ✅ Database migrations applied
- ✅ Basic UI pages created

## What's Next?

### Phase 2: Car CRUD + Image Uploads
- Create car listing form
- Multi-image uploader
- Car detail pages
- Public car listing page

### Phase 3: Video Generation
- FFmpeg integration
- Vertical video creation (1080x1920)
- Text overlays
- Video preview

### Phase 4: Meta Publishing
- Facebook Page integration
- Instagram Reels integration
- Publish logs
- Retry functionality

## Troubleshooting

### "Cannot find module" errors
These TypeScript errors are expected until dependencies are installed:
```bash
npm install
```

### Port 3000 already in use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
PORT=3001 npm run dev
```

### Supabase connection fails
1. Verify credentials in `.env.local`
2. Check Supabase project is active
3. Test connection in Supabase dashboard
4. See `docs/SUPABASE_SETUP.md` for detailed troubleshooting

### FFmpeg not found
```bash
# macOS
brew install ffmpeg

# Verify
which ffmpeg
ffmpeg -version
```

### Build errors
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Try build again
npm run build
```

## Development Tips

### Hot Reload
Next.js automatically reloads when you save files. If it doesn't:
1. Check terminal for errors
2. Restart dev server: `Ctrl+C` then `npm run dev`

### Database Changes
After modifying database schema:
1. Update SQL in `db/migrations/`
2. Run migration in Supabase SQL Editor
3. Update TypeScript types in `types/database.ts`

### Viewing Logs
- **Browser Console**: F12 or Cmd+Option+I
- **Server Logs**: Check terminal running `npm run dev`
- **Supabase Logs**: Supabase Dashboard → Logs

## Docker Setup (Optional)

For production-like environment:

```bash
# Build image
docker-compose build

# Run container
docker-compose up

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## Getting Help

1. Check `README.md` for overview
2. See `docs/SUPABASE_SETUP.md` for Supabase issues
3. Check browser console for client errors
4. Check terminal for server errors
5. Review Supabase dashboard logs

## Next Steps

Once Phase 1 is working:
1. Proceed to Phase 2 implementation
2. Test each feature as it's built
3. Keep the dev server running
4. Monitor terminal for errors

---

**Ready to continue?** Let me know when Phase 1 is working and we'll proceed to Phase 2!
